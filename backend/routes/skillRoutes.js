import { Router } from 'express';
import { getSupabaseAdmin, isSupabaseConfigured } from '../services/supabaseService.js';

const router = Router();

const DEFAULT_SKILLS = [
  { skill_name: 'React', category: 'Frontend' },
  { skill_name: 'JavaScript', category: 'Frontend' },
  { skill_name: 'HTML & CSS', category: 'Frontend' },
  { skill_name: 'UI/UX Design', category: 'Design' },
  { skill_name: 'Figma', category: 'Design' },
  { skill_name: 'Graphic Design', category: 'Design' },
  { skill_name: 'Canva', category: 'Design' },
  { skill_name: 'Python', category: 'Data & AI' },
  { skill_name: 'Machine Learning', category: 'Data & AI' },
  { skill_name: 'Data Analytics', category: 'Data & AI' },
  { skill_name: 'SQL', category: 'Data & AI' },
  { skill_name: 'Java', category: 'Backend' },
  { skill_name: 'Node.js', category: 'Backend' },
  { skill_name: 'Backend Development', category: 'Backend' },
  { skill_name: 'Android Development', category: 'Mobile' },
  { skill_name: 'Video Editing', category: 'Media' },
  { skill_name: 'Motion Graphics', category: 'Media' },
  { skill_name: 'Photography', category: 'Media' },
  { skill_name: 'Photo Editing', category: 'Media' },
  { skill_name: 'Digital Marketing', category: 'Marketing' },
  { skill_name: 'SEO', category: 'Marketing' },
  { skill_name: 'Content Writing', category: 'Writing' },
  { skill_name: 'Communication', category: 'Soft Skills' },
];

router.get('/', async (_req, res, next) => {
  try {
    if (!isSupabaseConfigured()) {
      return res.json({ skills: DEFAULT_SKILLS, source: 'catalog' });
    }
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('skills')
      .select('id, skill_name, category')
      .order('category', { ascending: true });

    if (error) return next(error);
    return res.json({ skills: data || DEFAULT_SKILLS, source: 'supabase' });
  } catch (err) {
    return next(err);
  }
});

export default router;
