import { Request, Response, NextFunction } from 'express';
import * as ContactModel from '../models/contact.model';
import { sendContactEmail } from '../utils/email.util';

export async function submitContact(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, subject, message } = req.body ?? {};
    if (![name, email, subject, message].every((v) => typeof v === 'string' && v.trim())) {
      res.status(400).json({ message: 'name, email, subject and message are required' });
      return;
    }
    if (!/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email) ||
        name.length > 100 || email.length > 150 || subject.length > 150 || message.length > 5000) {
      res.status(400).json({ message: 'Invalid email or input too long' });
      return;
    }
    await ContactModel.createContact(name, email, subject, message);
    await sendContactEmail(name, email, subject, message).catch(console.error);
    res.status(201).json({ message: 'Message sent successfully' });
  } catch (err) { next(err); }
}