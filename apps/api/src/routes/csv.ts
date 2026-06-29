import { Router, Request, Response } from 'express';
import { parseCSV, toCSV, validateCSV } from '../nodes/csv';
import { insert, select } from '../db';
import crypto from 'crypto';

const router = Router();

router.post('/import', (req: Request, res: Response) => {
  try {
    const { content, delimiter, hasHeaders, workflowId } = req.body;
    if (!content) return res.status(400).json({ error: 'CSV content required' });

    const validation = validateCSV(content, { delimiter, headers: hasHeaders !== false });
    if (!validation.valid) {
      return res.status(400).json({ error: 'Invalid CSV', details: validation.errors });
    }

    const data = parseCSV(content, { delimiter, headers: hasHeaders !== false });
    res.json({
      success: true,
      rows: data.length,
      columns: Object.keys(data[0] || {}).length,
      headers: Object.keys(data[0] || {}),
      data: data.slice(0, 100),
      preview: data.slice(0, 5)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/export', (req: Request, res: Response) => {
  try {
    const { data, delimiter, hasHeaders } = req.body;
    if (!data || !Array.isArray(data)) return res.status(400).json({ error: 'Data array required' });

    const csv = toCSV(data, { delimiter, headers: hasHeaders !== false });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=export.csv');
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/validate', (req: Request, res: Response) => {
  try {
    const { content, delimiter, hasHeaders } = req.body;
    if (!content) return res.status(400).json({ error: 'CSV content required' });

    const result = validateCSV(content, { delimiter, headers: hasHeaders !== false });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/parse-file', (req: Request, res: Response) => {
  try {
    const { base64, filename, delimiter, hasHeaders } = req.body;
    if (!base64) return res.status(400).json({ error: 'Base64 file content required' });

    const content = Buffer.from(base64, 'base64').toString('utf-8');
    const data = parseCSV(content, { delimiter, headers: hasHeaders !== false });

    res.json({
      success: true,
      filename,
      rows: data.length,
      headers: Object.keys(data[0] || {}),
      preview: data.slice(0, 10)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export const csvRoutes = router;
