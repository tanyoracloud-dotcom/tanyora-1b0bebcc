import { createFileRoute, Link } from '@tanstack/react-router';
import { LifeBuoy, Mail, ShieldCheck, ChevronRight, MessageSquare } from 'lucide-react';
import { ContactForm } from '@/components/ContactForm';
import { Button } from '@/components/ui/button';
import { pageHead, site } from '@/lib/site';

export const Route = createFileRoute('/_authenticated/support')({
  head: () => pageHead('Account Support', 'Get help with your Tanyora files, account and payouts.', undefined, true),
  component: Support,
});
function Support() {
  return (
    <div className="account-support space-y-6">
      <header className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-primary"><MessageSquare aria-hidden="true" className="size-6" /></span>
        <div className="min-w-0"><h1 className="text-2xl font-bold">Support</h1><p className="mt-1 text-sm leading-relaxed text-muted-foreground">We're here to help with your account and files.</p></div>
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0"><ContactForm /></div>
        <aside aria-label="More support options" className="min-w-0 divide-y divide-border md:border-l md:pl-6">
          <section className="pb-5">
            <div className="flex items-center gap-2.5"><LifeBuoy aria-hidden="true" className="size-5 shrink-0 text-primary" /><h2 className="text-base font-semibold">Help center</h2></div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Answers about uploads, sharing and payouts.</p>
            <Button variant="link" asChild className="mt-2 h-auto min-h-11 justify-start whitespace-normal px-0 text-left text-sm"><Link to="/faq">Frequently asked questions<ChevronRight aria-hidden="true" className="size-4 shrink-0" /></Link></Button>
          </section>
          <section className="py-5">
            <div className="flex items-center gap-2.5"><Mail aria-hidden="true" className="size-5 shrink-0 text-primary" /><h2 className="text-base font-semibold">Email support</h2></div>
            <Button variant="link" asChild className="mt-2 h-auto min-h-11 max-w-full justify-start whitespace-normal px-0 text-left text-sm"><a href={`mailto:${site.supportEmail}`} className="break-all">{site.supportEmail}</a></Button>
          </section>
          <section className="pt-5">
            <div className="flex items-center gap-2.5"><ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-success" /><h2 className="text-base font-semibold">Keep your account safe</h2></div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Never share your password, OTP or private bot tokens.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}