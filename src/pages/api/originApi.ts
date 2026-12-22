// Next.js API route support: https://nextjs.org/docs/api-routes/introduction
import type { NextApiRequest, NextApiResponse } from 'next';
import { OriginData, originData } from '@/utilities/originData';

export default function handler(req: NextApiRequest, res: NextApiResponse<OriginData>) {
  res.status(200).json(originData);
}
