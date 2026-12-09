import pool from '../config/db';

const parse = (v: any) => (typeof v === 'string' ? JSON.parse(v) : v);

export async function getAllSections() {
  const [rows] = await pool.execute<any[]>(`SELECT section_key, content FROM page_sections`);
  const result: Record<string, any> = {};
  rows.forEach(r => { result[r.section_key] = parse(r.content); });
  return result;
}

// Insert or update (also restores a deleted section)
export async function saveSection(key: string, content: object) {
  await pool.execute(
    `INSERT INTO page_sections (section_key, content) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE content = VALUES(content)`,
    [key, JSON.stringify(content)],
  );
}

export async function deleteSection(key: string) {
  await pool.execute(`DELETE FROM page_sections WHERE section_key = ?`, [key]);
}