import { Link } from '@tanstack/react-router';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';

/** Shown instead of Follow when JustIn Sports views a page it manages. */
export function ManagePageButton({ variant = 'sport' }: { variant?: 'sport' | 'default' }) {
  const { lang } = useLang();
  return <Button variant={variant} asChild><Link to="/manage"><ShieldCheck size={17} />{lang === 'zh' ? '管理此页' : 'Manage page'}</Link></Button>;
}
