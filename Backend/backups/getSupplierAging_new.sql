SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getSupplierAging_new]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX) = NULL,
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',
  @intervalType NVARCHAR(10) = 'Days',
  @branchId INT = NULL,
  @salesEmpId INT = NULL,
  @summary BIT = 0,
  @supplierCodes NVARCHAR(MAX) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  IF (@customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = '')
     AND (@supplierCodes IS NOT NULL AND LTRIM(RTRIM(@supplierCodes)) <> '')
    SET @customerCodes = @supplierCodes;

  -- normalise date type
  SET @dateType = CASE @dateType
      WHEN 'posting_date' THEN 'Posting Date'
      WHEN 'due_date'     THEN 'Due Date'
      WHEN 'invoice_date' THEN 'Document Date'
      WHEN 'Posting Date' THEN 'Posting Date'
      WHEN 'Due Date'     THEN 'Due Date'
      WHEN 'Document Date' THEN 'Document Date'
      ELSE 'Posting Date' END;

  DECLARE @dateColumnPI  NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'pi.due_date'  WHEN 'Document Date' THEN 'pi.invoice_date'    ELSE 'pi.posting_date'  END;
  DECLARE @dateColumnPAP NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'pap.due_date' WHEN 'Document Date' THEN 'pap.invoice_date'   ELSE 'pap.posting_date' END;
  DECLARE @dateColumnPCM NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'pcm.due_date' WHEN 'Document Date' THEN 'pcm.credit_date'    ELSE 'pcm.posting_date' END;
  DECLARE @dateColumnOP  NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'op.due_date'  WHEN 'Document Date' THEN 'op.document_date'   ELSE 'op.posting_date'  END;
  DECLARE @dateColumnOPBP NVARCHAR(100) = REPLACE(@dateColumnOP, 'op.', 'opbp.');
  DECLARE @dateColumnJE  NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'je.due_date'  WHEN 'Document Date' THEN 'je.document_date'   ELSE 'je.posting_date'  END;
  DECLARE @dateColumnIP  NVARCHAR(100) = CASE @dateType WHEN 'Due Date' THEN 'ip.due_date'  WHEN 'Document Date' THEN 'ip.document_date'   ELSE 'ip.posting_date'  END;

  DECLARE @opNotCancelled NVARCHAR(MAX) = '
      AND NOT EXISTS (
          SELECT 1 FROM dbo.outgoing_payments opc
          WHERE opc.status = ''Cancelled''
            AND opc.outgoing_no = op.outgoing_no
            AND opc.vendor_id = op.vendor_id
            AND opc.document_date = op.document_date)';

  DECLARE @ipNotCancelled NVARCHAR(MAX) = '
      AND NOT EXISTS (
          SELECT 1 FROM dbo.incoming_payments ipc
          WHERE ipc.status = ''Cancelled''
            AND ipc.incoming_no = ip.incoming_no
            AND ipc.vendor_id = ip.vendor_id
            AND ipc.document_date = ip.document_date)';

  DECLARE @sql NVARCHAR(MAX);

  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
  BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND LOWER(partner_type) IN ('supplier', 'vendor')

    SET @customerCodes = ISNULL(@customerCodes, '')
  END

  DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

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

  DECLARE @prevBreakpoint INT = -1;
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

  DECLARE @agingBlockPI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnPI),  '{AMT}', 'ISNULL(pi.balance_amount, 0) * (CASE WHEN ISNULL(pi.exchange_rate, 0) = 0 THEN 1 ELSE pi.exchange_rate END)');
  DECLARE @agingBlockPAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnPAP), '{AMT}', '-ISNULL(pap.balance_amount, 0) * (CASE WHEN ISNULL(pap.exchange_rate, 0) = 0 THEN 1 ELSE pap.exchange_rate END)');
  DECLARE @agingBlockPCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnPCM), '{AMT}', '-ISNULL(pcm.balance_amount, 0) * (CASE WHEN ISNULL(pcm.exchange_rate, 0) = 0 THEN 1 ELSE pcm.exchange_rate END)');
  DECLARE @agingBlockOP  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnOP),  '{AMT}',
    '-(CASE WHEN ISNULL(op.open_balance, op.total_amount) < op.total_amount - ISNULL(rc.rec, 0)
              THEN ISNULL(op.open_balance, op.total_amount)
              ELSE op.total_amount - ISNULL(rc.rec, 0) END)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}',
    '(CASE WHEN ISNULL(jea.is_internal_reconsilation, 0) = 1 AND jea.balance_amount IS NOT NULL
           THEN SIGN(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)) * ABS(jea.balance_amount)
           ELSE ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0) END)');
  -- FIX 3: net of reconciliation, same as balance_due below
  DECLARE @agingBlockIP  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP),  '{AMT}',
    '(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
        SELECT SUM(ABS(iri.amount_to_reconcile))
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''IP''
          AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
    ), 0))');

  DECLARE @summarySql NVARCHAR(MAX) = '';

  IF @summary = 1
  BEGIN
    DECLARE @bucketSumCols NVARCHAR(MAX) = '';
    DECLARE @bucketOutCols NVARCHAR(MAX) = '';
    DECLARE @b INT = 1;
    WHILE @b <= @bucketCount
    BEGIN
      SET @bucketSumCols += ', SUM(l.aging_' + CAST(@b AS NVARCHAR(10)) + ') AS aging_' + CAST(@b AS NVARCHAR(10));
      SET @bucketOutCols += ', -(ISNULL(la.aging_' + CAST(@b AS NVARCHAR(10)) + ', 0) + ISNULL(oa.aging_' + CAST(@b AS NVARCHAR(10)) + ', 0)) AS aging_' + CAST(@b AS NVARCHAR(10));
      SET @b += 1;
    END

    DECLARE @periodCol NVARCHAR(20) =
      CASE @dateType WHEN 'Due Date' THEN 'due_date' WHEN 'Document Date' THEN 'doc_date' ELSE 'posting_date' END;

    SET @summarySql = '
    ;WITH LineAgg AS (
        SELECT l.businessPartnerID,
               SUM(CASE WHEN l.' + @periodCol + ' BETWEEN @fdate AND @tdate THEN
                     CASE WHEN l.type IN (''Invoice'', ''Incoming Payment'') THEN ISNULL(l.doc_total, 0)
                          WHEN l.type = ''Opening Balance'' AND l.doc_total > 0 THEN l.doc_total
                          WHEN l.type = ''Journal Entry'' AND l.balance_due > 0 THEN l.balance_due
                          ELSE 0 END
                    ELSE 0 END) AS debit_amount,
               SUM(CASE WHEN l.' + @periodCol + ' BETWEEN @fdate AND @tdate THEN
                     CASE WHEN l.type IN (''Advance Payment'', ''Credit Memo'') THEN ISNULL(l.doc_total, 0)
                          WHEN l.type = ''Opening Balance'' AND l.doc_total < 0 THEN -l.doc_total
                          WHEN l.type = ''Journal Entry'' AND l.balance_due < 0 THEN -l.balance_due
                          ELSE 0 END
                    ELSE 0 END) AS other_credits,
               SUM(l.future_rem_balance) AS future_balance,
               SUM(l.balance_due) AS aging_total
               ' + @bucketSumCols + '
        FROM #lines l
        GROUP BY l.businessPartnerID
    ),
    -- FIX 2: #lines already holds every OPEN document dated <= @adate at its open balance.
    -- Only Bp Opening items dated before @fdate are missing from #lines, so only they are added here.
    OpeningAging AS (
        SELECT bod.bp_id AS businessPartnerID,
               -ISNULL(bod.opening_balance, 0) AS balance_due,
               ' + REPLACE(
                     REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
                     '{AMT}',
                     '-ISNULL(bod.opening_balance, 0)') + '
        FROM dbo.bp_opening_items bod
        INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
          AND ISNULL(bod.opening_balance, 0) <> 0
          AND bo.document_date < @fdate
          AND bo.document_date <= @adate
          AND bod.bp_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ),
    OpeningAgingAgg AS (
        SELECT businessPartnerID, SUM(balance_due) AS opening_aging_total,
               SUM(future_rem_balance) AS opening_future_balance
               ' + REPLACE(@bucketSumCols, 'l.aging_', 'oa.aging_') + '
        FROM OpeningAging oa
        GROUP BY businessPartnerID
    ),
    Collected AS (
        SELECT op.vendor_id AS bp_id, SUM(ISNULL(op.total_amount, 0)) AS collected
        FROM dbo.outgoing_payments op
        WHERE ' + @dateColumnOP + ' BETWEEN @fdate AND @tdate' + @opNotCancelled + '
        GROUP BY op.vendor_id
    ),
    InvSales AS (
        SELECT d.businessPartnerID, STRING_AGG(d.SalesPerson, '', '') AS invoice_sales_emp
        FROM (SELECT DISTINCT businessPartnerID, SalesPerson
              FROM #lines
              WHERE type = ''Invoice'' AND SalesPerson IS NOT NULL) d
        GROUP BY d.businessPartnerID
    )
    SELECT * FROM (
        SELECT
            o.customer_code,
            o.customer_name,
            o.SalesPerson AS sales_executive_bp,
            ISNULL(s.invoice_sales_emp, '''') AS invoice_sales_employee,
            o.BranchName,
            -o.opening_balance AS opening_balance,
            ISNULL(la.debit_amount, 0) AS debit_amount,
            ISNULL(cl.collected, 0) + ISNULL(la.other_credits, 0) AS collected_amount,
            -(o.opening_balance + ISNULL(la.debit_amount, 0)
                - (ISNULL(cl.collected, 0) + ISNULL(la.other_credits, 0))) AS closing_balance,
            -(ISNULL(la.aging_total, 0) + ISNULL(oa.opening_aging_total, 0)) AS aging_total,
            -(ISNULL(la.future_balance, 0) + ISNULL(oa.opening_future_balance, 0)) AS future_balance
            ' + @bucketOutCols + '
        FROM #opening o
        INNER JOIN dbo.businesspartners bp ON bp.id = o.businessPartnerID
        LEFT JOIN LineAgg la ON la.businessPartnerID = o.businessPartnerID
        LEFT JOIN OpeningAgingAgg oa ON oa.businessPartnerID = o.businessPartnerID
        LEFT JOIN Collected cl ON cl.bp_id = o.businessPartnerID
        LEFT JOIN InvSales s ON s.businessPartnerID = o.businessPartnerID
        WHERE (@branchId IS NULL OR bp.branch_showroom_id = @branchId)
          AND (@salesEmpId IS NULL OR bp.sales_emp_id = @salesEmpId OR la.businessPartnerID IS NOT NULL)
    ) x
    WHERE x.opening_balance <> 0 OR x.debit_amount <> 0 OR x.collected_amount <> 0 OR x.aging_total <> 0
    ORDER BY x.customer_code;
    ';
  END

  SET @sql = CAST('
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        pi.id,
        pi.invoice_no AS doc_no,
        pi.invoice_date AS doc_date,
        pi.posting_date,
        pi.due_date,
        pt.name AS payment_term,
        pi.vendor_ref_no AS customer_ref_no,
        pi.bill_no AS customer_order_no,
        ''Invoice'' AS type,
        ISNULL(pj.amt, pi.total * (CASE WHEN ISNULL(pi.exchange_rate, 0) = 0 THEN 1 ELSE pi.exchange_rate END)) AS doc_total,
        ISNULL(pi.balance_amount, 0) * (CASE WHEN ISNULL(pi.exchange_rate, 0) = 0 THEN 1 ELSE pi.exchange_rate END) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockPI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = pi.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ISNULL(pi.branch_id, c.branch_showroom_id)) AS BranchName,
        pi.remarks
    INTO #lines
    FROM dbo.purchase_invoice pi
    INNER JOIN dbo.businesspartners c ON pi.vendor_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = pi.payment_term_id
    OUTER APPLY (
        SELECT SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)) AS amt
        FROM dbo.journal_entry je
        INNER JOIN dbo.journal_entry_accounting jea ON jea.journal_id = je.id
        WHERE je.origin = ''PI''
          AND CAST(je.origin_no AS NVARCHAR(50)) = CAST(pi.id AS NVARCHAR(50))
          AND jea.gl_account_id = pi.vendor_id
          AND ISNULL(je.is_active, 1) = 1
    ) pj
    WHERE pi.is_active = 1
      AND (ISNULL(pi.balance_amount, 0) != 0 OR ' + @dateColumnPI + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR pi.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnPI + ' <= @adate

    UNION ALL
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        pap.id,
        pap.invoice_no AS doc_no,
        pap.invoice_date AS doc_date,
        pap.posting_date,
        pap.due_date,
        pt.name AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        pap.total * (CASE WHEN ISNULL(pap.exchange_rate, 0) = 0 THEN 1 ELSE pap.exchange_rate END) AS doc_total,
        -ISNULL(pap.balance_amount, 0) * (CASE WHEN ISNULL(pap.exchange_rate, 0) = 0 THEN 1 ELSE pap.exchange_rate END) AS balance_due,
        ' + @agingBlockPAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = pap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ISNULL(pap.branch_id, c.branch_showroom_id)) AS BranchName,
        pap.remarks
    FROM dbo.purchase_advancepay pap
    INNER JOIN dbo.businesspartners c ON pap.vendor_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = pap.payment_term_id
    WHERE ISNULL(pap.is_active, 1) = 1
      AND (ISNULL(pap.balance_amount, 0) != 0 OR ' + @dateColumnPAP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR pap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnPAP + ' <= @adate

    UNION ALL
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        pcm.id,
        pcm.credit_no AS doc_no,
        pcm.credit_date AS doc_date,
        pcm.posting_date,
        pcm.due_date,
        pt.name AS payment_term,
        pcm.vendor_ref_no AS customer_ref_no,
        pcm.bill_no AS customer_order_no,
        ''Credit Memo'' AS type,
        pcm.total * (CASE WHEN ISNULL(pcm.exchange_rate, 0) = 0 THEN 1 ELSE pcm.exchange_rate END) AS doc_total,
        -ISNULL(pcm.balance_amount, 0) * (CASE WHEN ISNULL(pcm.exchange_rate, 0) = 0 THEN 1 ELSE pcm.exchange_rate END) AS balance_due,
        ' + @agingBlockPCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = pcm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ISNULL(pcm.branch_id, c.branch_showroom_id)) AS BranchName,
        pcm.remarks
    FROM dbo.purchase_creditmemo pcm
    INNER JOIN dbo.businesspartners c ON pcm.vendor_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = pcm.payment_term_id
    WHERE ISNULL(pcm.is_active, 1) = 1
      AND (ISNULL(pcm.balance_amount, 0) != 0 OR ' + @dateColumnPCM + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR pcm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnPCM + ' <= @adate

    UNION ALL
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        op.id,
        op.outgoing_no AS doc_no,
        op.document_date AS doc_date,
        op.posting_date,
        op.due_date,
        NULL AS payment_term,
        op.reference AS customer_ref_no,
        NULL AS customer_order_no,
        ''Outgoing Payment (On Account)'' AS type,
        op.total_amount AS doc_total,
        -(CASE WHEN ISNULL(op.open_balance, op.total_amount) < op.total_amount - ISNULL(rc.rec, 0)
               THEN ISNULL(op.open_balance, op.total_amount)
               ELSE op.total_amount - ISNULL(rc.rec, 0) END) AS balance_due,
        ' + @agingBlockOP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = op.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ISNULL(op.branch_id, c.branch_showroom_id)) AS BranchName,
        op.remarks
    FROM dbo.outgoing_payments op
    INNER JOIN dbo.businesspartners c ON op.vendor_id = c.id
    OUTER APPLY (
        SELECT SUM(ABS(iri.amount_to_reconcile)) AS rec
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''OP''
          AND iri.origin_no = CAST(op.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
          -- ignore groups whose only counterparts are payments of OTHER vendors (cross-vendor contra)
          AND EXISTS (
              SELECT 1 FROM dbo.internal_reconciliation_items x
              WHERE x.parent_id = iri.parent_id
                AND NOT (x.origin = ''OP'' AND x.origin_no = CAST(op.id AS NVARCHAR(50)))
                AND NOT (
                      (x.origin = ''IP'' AND NOT EXISTS (
                          SELECT 1 FROM dbo.incoming_payments xi
                          WHERE CAST(xi.id AS NVARCHAR(50)) = x.origin_no AND xi.vendor_id = op.vendor_id))
                   OR (x.origin = ''OP'' AND NOT EXISTS (
                          SELECT 1 FROM dbo.outgoing_payments xo
                          WHERE CAST(xo.id AS NVARCHAR(50)) = x.origin_no AND xo.vendor_id = op.vendor_id))
                )
          )
    ) rc
    WHERE op.payment_on_account = 1
      AND (ISNULL(op.open_balance, op.total_amount) != 0 OR ' + @dateColumnOP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR op.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnOP + ' <= @adate' + @opNotCancelled + '

    UNION ALL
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
        (ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)) AS balance_due,
        ' + @agingBlockJE + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ISNULL(je.branch_id, c.branch_showroom_id)) AS BranchName,
        CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
    FROM dbo.journal_entry je
    INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
    INNER JOIN dbo.businesspartners c
        ON jea.gl_account_id = c.id
       AND jea.control_account_id = c.accounts_receivable_id
    WHERE je.origin = ''JE''
      AND ISNULL(je.is_active, 1) = 1
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnJE + ' <= @adate

    UNION ALL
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
        ''Incoming Payment'' AS type,
        ip.total_amount AS doc_total,
        (ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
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
        (SELECT name FROM branch_details WHERE id = ISNULL(ip.branch_showroom_id, c.branch_showroom_id)) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
      AND (ISNULL(ip.open_balance, ip.total_amount) != 0 OR ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate' + @ipNotCancelled + '

    UNION ALL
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
        -bod.original_opening_balance AS doc_total,
        -bod.opening_balance AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '-(bod.opening_balance - ISNULL((SELECT SUM(opi2.total_payment) FROM dbo.outgoing_payments_items opi2 WHERE opi2.document_type = ''Bp Opening'' AND opi2.invoice_id = bo.id), 0))'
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
            SELECT SUM(opi3.total_payment)
            FROM dbo.outgoing_payments_items opi3
            WHERE opi3.document_type = ''Bp Opening''
              AND opi3.invoice_id = bo.id
          ), 0), 0) != 0;

    SELECT * FROM #lines ORDER BY customer_code, doc_date;

    ;WITH PreFdateActivity AS (
        SELECT pi.vendor_id AS bp_id, ISNULL(pj.amt, ISNULL(pi.total, 0) * (CASE WHEN ISNULL(pi.exchange_rate, 0) = 0 THEN 1 ELSE pi.exchange_rate END)) AS amount
        FROM dbo.purchase_invoice pi
        OUTER APPLY (
        SELECT SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)) AS amt
        FROM dbo.journal_entry je
        INNER JOIN dbo.journal_entry_accounting jea ON jea.journal_id = je.id
        WHERE je.origin = ''PI''
          AND CAST(je.origin_no AS NVARCHAR(50)) = CAST(pi.id AS NVARCHAR(50))
          AND jea.gl_account_id = pi.vendor_id
          AND ISNULL(je.is_active, 1) = 1
    ) pj
        WHERE pi.is_active = 1 AND ' + @dateColumnPI + ' < @fdate

        UNION ALL
        SELECT pap.vendor_id, -ISNULL(pap.total, 0) * (CASE WHEN ISNULL(pap.exchange_rate, 0) = 0 THEN 1 ELSE pap.exchange_rate END)
        FROM dbo.purchase_advancepay pap
        WHERE ISNULL(pap.is_active, 1) = 1 AND ' + @dateColumnPAP + ' < @fdate

        UNION ALL
        SELECT pcm.vendor_id, -ISNULL(pcm.total, 0) * (CASE WHEN ISNULL(pcm.exchange_rate, 0) = 0 THEN 1 ELSE pcm.exchange_rate END)
        FROM dbo.purchase_creditmemo pcm
        WHERE ISNULL(pcm.is_active, 1) = 1 AND ' + @dateColumnPCM + ' < @fdate

        -- FIX 1: ALL non-cancelled outgoing payments before @fdate (on-account AND payments made
        -- directly against invoices / Bp Opening docs). BPAnchor no longer nets payments.
        UNION ALL
        SELECT op.vendor_id, -ISNULL(op.total_amount, 0)
        FROM dbo.outgoing_payments op
        WHERE ' + @dateColumnOP + ' < @fdate' + @opNotCancelled + '

        UNION ALL
        SELECT ip.vendor_id, ISNULL(ip.total_amount, 0)
        FROM dbo.incoming_payments ip
        WHERE ip.payment_on_account = 1 AND ' + @dateColumnIP + ' < @fdate' + @ipNotCancelled + '

        UNION ALL
        SELECT c2.id, (ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0))
        FROM dbo.journal_entry je
        INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
        INNER JOIN dbo.businesspartners c2
            ON jea.gl_account_id = c2.id
           AND jea.control_account_id = c2.accounts_receivable_id
        WHERE je.origin = ''JE''
          AND ISNULL(je.is_active, 1) = 1
          AND ' + @dateColumnJE + ' < @fdate
    ),
    PreFdateActivityAgg AS (
        SELECT bp_id, SUM(amount) AS net_amount
        FROM PreFdateActivity
        GROUP BY bp_id
    ),
    BPAnchor AS (
        SELECT
            bod.bp_id,
            -SUM(ISNULL(bod.opening_balance, 0)) AS balance_due,
            -SUM(ISNULL(bod.original_opening_balance, 0)) AS opening_balance
        FROM dbo.bp_opening_items bod
        INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
          AND bo.document_date < @fdate
        GROUP BY bod.bp_id
    ),
    LatestAnchor AS (
        SELECT bp_id, opening_balance, balance_due
        FROM BPAnchor
    )
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) + ISNULL(pfa.net_amount, 0) AS opening_balance,
        ISNULL(la.balance_due, 0) AS balance_due,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
        c.branch_showroom_id AS BranchId      -- FIX 4: controller branch filter needs this
    INTO #opening
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    LEFT JOIN PreFdateActivityAgg pfa ON pfa.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    SELECT * FROM #opening;

    ;WITH InvoicePayments AS (
        SELECT
            opi.invoice_id,
            op.outgoing_no,
            op.id AS outgoing_payment_id,
            opi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY opi.invoice_id ORDER BY op.posting_date DESC, op.id DESC) AS rn
        FROM dbo.outgoing_payments_items opi
        INNER JOIN dbo.outgoing_payments op ON opi.outgoing_payment_id = op.id
        INNER JOIN dbo.purchase_invoice pi3 ON opi.invoice_id = pi3.id
        WHERE pi3.vendor_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
          AND ISNULL(opi.document_type, '''') <> ''Bp Opening''
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN outgoing_no END) AS outgoing_no,
        MAX(CASE WHEN rn = 1 THEN outgoing_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN outgoing_payment_id END) AS outgoing_payment_id,
        MAX(CASE WHEN rn = 1 THEN outgoing_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    SELECT
        c.code AS customer_code,
        SUM(opi.total_payment) AS opening_balance_collected,
        MAX(op.outgoing_no) AS outgoing_no,
        MAX(op.outgoing_no) AS incoming_no,
        MAX(op.id) AS outgoing_payment_id,
        MAX(op.id) AS incoming_payment_id
    FROM dbo.outgoing_payments_items opi
    INNER JOIN dbo.outgoing_payments op ON opi.outgoing_payment_id = op.id
    INNER JOIN dbo.bp_opening bo ON bo.id = opi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = op.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = op.vendor_id
    WHERE opi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnOP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ' + @summarySql;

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