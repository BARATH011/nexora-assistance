/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 26-09-2026 11:09:54 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}',
    '-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
        SELECT SUM(ABS(iri.amount_to_reconcile))
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''IP''
          AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
    ), 0))');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND (ISNULL(si.balance_amount, 0) != 0 OR ' + @dateColumn + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR si.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND (ISNULL(sap.balance_amount, 0) != 0 OR ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR sap.branch_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND (ISNULL(scm.balance_amount, 0) != 0 OR ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR scm.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
			SELECT SUM(ABS(iri.amount_to_reconcile))
			FROM dbo.internal_reconciliation_items iri
			INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
			WHERE iri.origin = ''IP''
				AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
				AND ir.status = ''Reconciled''
				AND ISNULL(iri.selected, 1) = 1
		), 0)) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND (ISNULL(ip.open_balance, ip.total_amount) != 0 OR ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR ip.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.id
   AND jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR je.branch_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        c.branch_showroom_id AS BranchId,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;




USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSalesInvoiceRegisterReport]    Script Date: 26-09-2026 01:28:06 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSalesInvoiceRegisterReport]
    @startDate  DATE,
    @endDate    DATE,
    @status     NVARCHAR(50)  = 'All',
    @customerId INT           = NULL,
    @companyId  INT           = NULL,
    @branchId   INT           = NULL,
    @itemNo     NVARCHAR(100) = NULL,
    @executiveId INT          = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        si.id,
        si.invoice_no,
        si.posting_date,
        si.invoice_date       AS document_date,
        si.due_date,
        si.status,
        si.customer_order_no,
        c.name                AS customer_name,
        c.code                AS customer_code,
        b.company_name        AS company_name,
        bd.name               AS branch_name,
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,
        i.item_no,
        i.name                AS item_name,
        w.warehouse_name      AS warehouse_name,
        sii.quantity,
        sii.uom_code,
        sii.selling_price,
        sii.unit_price,
        sii.mrp_unit_price,
        sii.discount_percent  AS discount_pct,
        sii.tax_code,
        sii.tax_rate,
        sii.tax_amount        AS line_tax_amount,
        calc.effective_total   AS line_total,
        CASE 
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            ELSE CAST(calc.effective_total AS DECIMAL(18,4)) / sii.quantity
        END                    AS sold_price,
        mrp.price              AS mrp_price,
        CASE
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            WHEN mrp.price IS NULL OR mrp.price = 0 THEN NULL
            ELSE CAST(
                    (CAST(calc.effective_total AS DECIMAL(18,4)) / sii.quantity) / mrp.price * 100
                 AS DECIMAL(18,2))
        END                    AS sold_percentage
    FROM sales_invoice si
    LEFT JOIN sales_invoice_items  sii ON sii.invoice_id = si.id
                                       AND ISNULL(sii.is_deleted, 0) = 0
    LEFT JOIN businesspartners     c   ON c.id           = si.customer_id
    LEFT JOIN company_details      b   ON b.id           = si.branch_id
    LEFT JOIN branch_details       bd  ON bd.id          = si.branch_showroom_id
    LEFT JOIN employee             e   ON e.id           = si.sales_emp_id
    LEFT JOIN warehouses           w   ON w.id           = sii.warehouse_id
    LEFT JOIN items                i   ON i.id           = sii.item_id
    OUTER APPLY (
        SELECT TOP 1 pli.price
        FROM price_list_items pli
        WHERE pli.price_list_id = 1              -- MRP
          AND pli.item_id       = sii.item_id
        ORDER BY pli.id DESC                      -- latest entry
    ) mrp
    OUTER APPLY (
        SELECT effective_total = ISNULL(sii.total,
            (ISNULL(sii.selling_price, 0) * ISNULL(sii.quantity, 0))
            - (ISNULL(sii.selling_price, 0) * ISNULL(sii.quantity, 0) * ISNULL(sii.discount_percent, 0) / 100.0)
            + ISNULL(sii.tax_amount, 0)
        )
    ) calc
    WHERE CAST(si.invoice_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status      = 'All' OR si.status       = @status)
      AND (@customerId  IS NULL OR si.customer_id  = @customerId)
      AND (@branchId    IS NULL OR si.branch_showroom_id     = @branchId)
      AND (@itemNo      IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND (@executiveId IS NULL OR si.sales_emp_id = @executiveId)
      AND ISNULL(si.is_active, 1) = 1
    ORDER BY si.invoice_date DESC, si.invoice_no;
END

----------------
ALTER TABLE journal_entry ADD bill_no NVARCHAR(100) NULL;
ALTER TABLE journal_entry ADD bill_date DATE NULL;