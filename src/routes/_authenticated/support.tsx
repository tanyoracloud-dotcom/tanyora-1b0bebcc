import { createFileRoute, Link } from '@tanstack/react-router';
import { LifeBuoy, Mail, ShieldCheck, ChevronRight } from 'lucide-react';
import { ContactForm } from '@/components/ContactForm';
import { Button } from '@/components/ui/button';
import { pageHead, site } from '@/lib/site';

export const Route = createFileRoute('/_authenticated/support')({
  head: () => pageHead('Account Support', 'Get help with your Tanyora files, account and payouts.', undefined, true),
  component: Support,
});
function Support() {
  return <div className="space-y-6"><div><h1 className="text-2xl font-bold">Support</h1><p className="mt-1 text-sm text-muted-foreground">We're here to help with your account and files.</p></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"><ContactForm /><aside className="space-y-4">
      <section className="account-card p-5"><LifeBuoy className="h-5 w-5 text-primary" /><h2 className="mt-3 text-base font-semibold">Help center</h2><p className="mt-1 text-sm text-muted-foreground">Answers about uploads, sharing and payouts.</p><Button variant="link" asChild className="mt-2 px-0"><Link to="/faq">Frequently asked questions<ChevronRight className="h-4 w-4" /></Link></Button></section>
      <section className="account-card p-5"><Mail className="h-5 w-5 text-primary" /><h2 className="mt-3 text-base font-semibold">Email support</h2><a href={`mailto:${site.supportEmail}`} className="mt-2 block break-all text-sm text-primary">{site.supportEmail}</a></section>
      <section className="account-card p-5"><ShieldCheck className="h-5 w-5 text-success" /><h2 className="mt-3 text-base font-semibold">Keep your account safe</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Never share your password, OTP or private bot tokens.</p></section>
    </aside></div></div>;
}