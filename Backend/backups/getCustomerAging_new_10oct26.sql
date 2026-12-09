 USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[getCustomerAging_new]    Script Date: 10/1/2026 1:31:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER   PROCEDURE [dbo].[getCustomerAging_new]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',
  @intervalType NVARCHAR(10) = 'Days',
  @branchId INT = NULL,
  @salesEmpId INT = NULL,
  @summary BIT = 0
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @dateColumn NVARCHAR(100);
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');

  DECLARE @dateColumnJE NVARCHAR(100);
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @dateColumnOP NVARCHAR(100);
  SET @dateColumnOP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'op.posting_date'
      WHEN 'Due Date' THEN 'op.due_date'
      WHEN 'Document Date' THEN 'op.document_date'
      ELSE 'op.posting_date'
    END;

  DECLARE @sql NVARCHAR(MAX);

  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
  BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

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

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  --DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-CASE WHEN scm.status = ''Closed'' THEN scm.total ELSE ISNULL(scm.balance_amount, 0) END');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  --DECLARE @agingBlockIP  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP),  '{AMT}', '-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL(ip.applied_amount, 0))');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}',
    '-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
        SELECT SUM(ABS(iri.amount_to_reconcile))
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''IP''
          AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
          -- AND EXISTS (
          --    SELECT 1
          --    FROM dbo.internal_reconciliation_items iri2
          --    WHERE iri2.parent_id = iri.parent_id
          --      AND (
          --           (iri2.origin = ''OB'' AND EXISTS (
          --               SELECT 1 FROM dbo.bp_opening_items boi
          --               WHERE boi.id = TRY_CAST(iri2.origin_no AS INT)
          --                 AND boi.bp_id = ip.vendor_id))
          --        OR (iri2.origin = ''SI'' AND EXISTS (
          --               SELECT 1 FROM dbo.sales_invoice si4
          --               WHERE si4.invoice_no = iri2.origin_no
          --                 AND si4.customer_id = ip.vendor_id))
          --        OR (iri2.origin = ''CM'' AND EXISTS (
          --               SELECT 1 FROM dbo.sales_creditmemo scm2
          --               WHERE scm2.credit_no = iri2.origin_no
          --                 AND scm2.customer_id = ip.vendor_id))
          --      )
          --)
    ), 0))');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');
  DECLARE @agingBlockOP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnOP), '{AMT}', 'ISNULL(op.open_balance, op.total_amount)');
  --DECLARE @agingBlockOP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnOP), '{AMT}',
  --  '(ISNULL(op.open_balance, op.total_amount) - ISNULL((
  --      SELECT SUM(ABS(iri.amount_to_reconcile))
  --      FROM dbo.internal_reconciliation_items iri
  --      INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
  --      WHERE iri.origin = ''OP''
  --        AND iri.origin_no = CAST(op.id AS NVARCHAR(50))
  --        AND ir.status = ''Reconciled''
  --        AND ISNULL(iri.selected, 1) = 1
  --        -- AND EXISTS (
  --        --    SELECT 1
  --        --    FROM dbo.internal_reconciliation_items iri2
  --        --    WHERE iri2.parent_id = iri.parent_id
  --        --      AND (
  --        --           (iri2.origin = ''OB'' AND EXISTS (
  --        --               SELECT 1 FROM dbo.bp_opening_items boi
  --        --               WHERE boi.id = TRY_CAST(iri2.origin_no AS INT)
  --        --                 AND boi.bp_id = ip.vendor_id))
  --        --        OR (iri2.origin = ''SI'' AND EXISTS (
  --        --               SELECT 1 FROM dbo.sales_invoice si4
  --        --               WHERE si4.invoice_no = iri2.origin_no
  --        --                 AND si4.customer_id = ip.vendor_id))
  --        --        OR (iri2.origin = ''CM'' AND EXISTS (
  --        --               SELECT 1 FROM dbo.sales_creditmemo scm2
  --        --               WHERE scm2.credit_no = iri2.origin_no
  --        --                 AND scm2.customer_id = ip.vendor_id))
  --        --      )
  --        --)
  --  ), 0))');

  DECLARE @summarySql NVARCHAR(MAX) = '';

  IF @summary = 1
  BEGIN
    DECLARE @bucketSumCols NVARCHAR(MAX) = '';
    DECLARE @bucketOutCols NVARCHAR(MAX) = '';
    DECLARE @b INT = 1;
    WHILE @b <= @bucketCount
    BEGIN
      SET @bucketSumCols += ', SUM(l.aging_' + CAST(@b AS NVARCHAR(10)) + ') AS aging_' + CAST(@b AS NVARCHAR(10));
      SET @bucketOutCols += ', ISNULL(la.aging_' + CAST(@b AS NVARCHAR(10)) + ', 0) + ISNULL(oa.aging_' + CAST(@b AS NVARCHAR(10)) + ', 0) AS aging_' + CAST(@b AS NVARCHAR(10));
      SET @b += 1;
    END

    DECLARE @periodCol NVARCHAR(20) =
      CASE @dateType WHEN 'Due Date' THEN 'due_date' WHEN 'Document Date' THEN 'doc_date' ELSE 'posting_date' END;

    DECLARE @openingAgingBlockSI NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn), '{AMT}', 'ISNULL(si.total, 0)');
    DECLARE @openingAgingBlockSAP NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.total, 0)');
    DECLARE @openingAgingBlockSCM NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.total, 0)');
    DECLARE @openingAgingBlockIP NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.total_amount, 0)');
    DECLARE @openingAgingBlockOP NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnOP), '{AMT}', 'ISNULL(op.total_amount, 0)');
    DECLARE @openingAgingBlockJE NVARCHAR(MAX) =
      REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE), '{AMT}', '(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0))');

    SET @summarySql = '
    ;WITH LineAgg AS (
        SELECT l.businessPartnerID,
               SUM(CASE WHEN l.' + @periodCol + ' BETWEEN @fdate AND @tdate THEN
                     CASE WHEN l.type IN (''Invoice'', ''Outgoing Payment'', ''Opening Balance'') THEN ISNULL(l.doc_total, 0)
                          WHEN l.type = ''Journal Entry'' AND l.balance_due > 0 THEN l.balance_due
                          ELSE 0 END
                   ELSE 0 END) AS debit_amount,
               SUM(CASE WHEN l.' + @periodCol + ' BETWEEN @fdate AND @tdate THEN
                     CASE WHEN l.type IN (''Advance Payment'', ''Credit Memo'') THEN ISNULL(l.doc_total, 0)
                          WHEN l.type = ''Journal Entry'' AND l.balance_due < 0 THEN -l.balance_due
                          ELSE 0 END
                   ELSE 0 END) AS other_credits,
               SUM(l.future_rem_balance) AS future_balance,
               SUM(l.balance_due) AS aging_total
               ' + @bucketSumCols + '
        FROM #lines l
        GROUP BY l.businessPartnerID
    ),
    OpeningAging AS (
        SELECT si.customer_id AS businessPartnerID, ISNULL(si.total, 0) AS balance_due, ' + @openingAgingBlockSI + '
        FROM dbo.sales_invoice si
        WHERE si.is_active = 1 AND ' + @dateColumn + ' < @fdate
          AND si.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

        UNION ALL
        SELECT sap.customer_id, -ISNULL(sap.total, 0), ' + @openingAgingBlockSAP + '
        FROM dbo.sales_adv_pay sap
        WHERE sap.is_active = 1 AND ' + @dateColumnSAP + ' < @fdate
          AND sap.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

        UNION ALL
        SELECT scm.customer_id, -ISNULL(scm.total, 0), ' + @openingAgingBlockSCM + '
        FROM dbo.sales_creditmemo scm
        WHERE scm.is_active = 1 AND ' + @dateColumnSCM + ' < @fdate
          AND scm.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

        UNION ALL
        SELECT ip.vendor_id, -ISNULL(ip.total_amount, 0), ' + @openingAgingBlockIP + '
        FROM dbo.incoming_payments ip
        WHERE ip.payment_on_account = 1 AND ' + @dateColumnIP + ' < @fdate
          AND ip.vendor_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

        UNION ALL
        SELECT c2.id, (ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), ' + @openingAgingBlockJE + '
        FROM dbo.journal_entry je
        INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
        INNER JOIN dbo.businesspartners c2
            ON jea.gl_account_id = c2.id
           AND jea.control_account_id = c2.accounts_receivable_id
        WHERE je.origin = ''JE'' AND ISNULL(je.is_active, 1) = 1 AND ' + @dateColumnJE + ' < @fdate
          AND c2.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

        UNION ALL
        SELECT op.vendor_id, ISNULL(op.total_amount, 0), ' + @openingAgingBlockOP + '
        FROM dbo.outgoing_payments op
        WHERE op.payment_on_account = 1 AND ' + @dateColumnOP + ' < @fdate
          AND op.vendor_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))

         UNION ALL
        SELECT bod.bp_id, (bod.original_opening_balance - ISNULL((
                SELECT SUM(ipi2.total_payment)
                FROM dbo.incoming_payments_items ipi2
                INNER JOIN dbo.incoming_payments ipbp ON ipbp.id = ipi2.incoming_payment_id
                WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id
                  AND ' + @dateColumnIPBP + ' < @fdate
            ), 0)),
            ' + REPLACE(
                  REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
                  '{AMT}',
				  'bod.opening_balance'
                  --'(bod.original_opening_balance - ISNULL((SELECT SUM(ipi3.total_payment) FROM dbo.incoming_payments_items ipi3 INNER JOIN dbo.incoming_payments ipbp ON ipbp.id = ipi3.incoming_payment_id WHERE ipi3.document_type = ''Bp Opening'' AND ipi3.invoice_id = bo.id AND ' + @dateColumnIPBP + ' < @fdate), 0))'
            ) + '
        FROM dbo.bp_opening_items bod
        INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1 AND ISNULL(bod.original_opening_balance, 0) <> 0 AND bo.document_date < @fdate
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
        SELECT ip.vendor_id AS bp_id, SUM(ISNULL(ip.total_amount, 0)) AS collected
        FROM dbo.incoming_payments ip
        WHERE ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
        GROUP BY ip.vendor_id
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
            o.opening_balance,
            ISNULL(la.debit_amount, 0) AS debit_amount,
            ISNULL(cl.collected, 0) + ISNULL(la.other_credits, 0) AS collected_amount,
            o.opening_balance + ISNULL(la.debit_amount, 0)
                - (ISNULL(cl.collected, 0) + ISNULL(la.other_credits, 0)) AS closing_balance,
            ISNULL(la.aging_total, 0) + ISNULL(oa.opening_aging_total, 0) AS aging_total,
            ISNULL(la.future_balance, 0) + ISNULL(oa.opening_future_balance, 0) AS future_balance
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
    INTO #lines
    FROM dbo.sales_invoice si
    INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
    WHERE si.is_active = 1
      AND (ISNULL(si.balance_amount, 0) != 0 OR ' + @dateColumn + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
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
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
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
        - ISNULL(scm.balance_amount, 0)  AS balance_due,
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
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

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
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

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
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnJE + ' <= @adate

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
        ''Outgoing Payment'' AS type,
        op.total_amount AS doc_total,
		(ISNULL(op.open_balance, op.total_amount) - ISNULL((
            SELECT SUM(ABS(iri.amount_to_reconcile))
            FROM dbo.internal_reconciliation_items iri
            INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
            WHERE iri.origin = ''OP''
                AND iri.origin_no = CAST(op.id AS NVARCHAR(50))
                AND ir.status = ''Reconciled''
                AND ISNULL(iri.selected, 1) = 1
        ), 0)) AS balance_due,

        
        ' + @agingBlockOP + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = op.branch_id) AS BranchName,
        op.remarks
    FROM dbo.outgoing_payments op
    INNER JOIN dbo.businesspartners c ON op.vendor_id = c.id
    WHERE op.payment_on_account = 1
      AND (ISNULL(op.open_balance, op.total_amount) != 0 OR ' + @dateColumnOP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
      AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnOP + ' <= @adate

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
        bod.original_opening_balance AS doc_total,
         bod.opening_balance AS balance_due,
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
          ), 0), 0) != 0;

    SELECT * FROM #lines ORDER BY customer_code, doc_date;

    ;WITH BPOpeningPayments AS (
        SELECT
            ipi.invoice_id AS bp_opening_id,
            SUM(ipi.total_payment) AS collected_amount
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
        WHERE ipi.document_type = ''Bp Opening''
          AND ' + @dateColumnIPBP + ' < @fdate
        GROUP BY ipi.invoice_id
    ),
    PreFdateActivity AS (
        SELECT si.customer_id AS bp_id, ISNULL(si.total, 0) AS amount
        FROM dbo.sales_invoice si
        WHERE si.is_active = 1 AND ' + @dateColumn + ' < @fdate

        UNION ALL
        SELECT sap.customer_id, -ISNULL(sap.total, 0)
        FROM dbo.sales_adv_pay sap
        WHERE sap.is_active = 1 AND ' + @dateColumnSAP + ' < @fdate

        UNION ALL
        SELECT scm.customer_id, -ISNULL(scm.total, 0)
        FROM dbo.sales_creditmemo scm
        WHERE scm.is_active = 1 AND ' + @dateColumnSCM + ' < @fdate

        UNION ALL
        SELECT ip.vendor_id, -ISNULL(ip.total_amount, 0)
        FROM dbo.incoming_payments ip
        WHERE ip.payment_on_account = 1 AND ' + @dateColumnIP + ' < @fdate

        UNION ALL
        SELECT op.vendor_id, ISNULL(op.total_amount, 0)
        FROM dbo.outgoing_payments op
        WHERE op.payment_on_account = 1 AND ' + @dateColumnOP + ' < @fdate

        UNION ALL
        SELECT c2.id, (ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0))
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
			SUM(bod.opening_balance) as balance_due,
            SUM(bod.original_opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
        FROM dbo.bp_opening_items bod
        INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
        LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id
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
		ISNULL(la.balance_due,0) as balance_due,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
    INTO #opening
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    LEFT JOIN PreFdateActivityAgg pfa ON pfa.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;
	
    SELECT * FROM #opening;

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
          AND ISNULL(ipi.document_type, '''') <> ''Bp Opening''
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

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
