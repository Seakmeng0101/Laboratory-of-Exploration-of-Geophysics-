import { Request, Response, NextFunction } from 'express';
import * as Model from '../models/pageSection.model';

const ALLOWED = ['hero', 'vision', 'mission', 'values'];

export async function getSections(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json({ sections: await Model.getAllSections() });
  } catch (err) { next(err); }
}

export async function updateSection(req: Request, res: Response, next: NextFunction) {
  try {
    const key = req.params.key as string;
    if (!ALLOWED.includes(key)) { res.status(400).json({ message: 'Invalid section' }); return; }
    const { content } = req.body;
    if (!content || typeof content !== 'object') {
      res.status(400).json({ message: 'content is required' });
      return;
    }
    await Model.saveSection(key, content);
    res.status(200).json({ message: 'Section saved', key, content });
  } catch (err) { next(err); }
}

export async function removeSection(req: Request, res: Response, next: NextFunction) {
  try {
    const key = req.params.key as string;
    if (!ALLOWED.includes(key)) { res.status(400).json({ message: 'Invalid section' }); return; }
    await Model.deleteSection(key);
    res.status(200).json({ message: 'Section deleted' });
  } catch (err) { next(err); }
}