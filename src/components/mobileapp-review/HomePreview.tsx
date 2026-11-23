import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Bell, Search, Sun, Cloud, CloudUpload, ChevronRight, Award, FileText, Image as ImageIcon, Film, Music, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatFileDate, formatSize } from '@/lib/format';
import { reviewPlan } from './plan-display';
import cloudArt from './assets/home-cloud.png';
import logo from './assets/icon.png';
import { type ReviewScreen } from './data';
import ref from './ReferenceScreens.module.css';
import s from './mobileapp-review.module.css';
import { ReviewNotice } from './ReviewNotice';
import { ReviewFileRow } from './ReviewFileRow';

// Props remain read-only; no native picker, file sharing or account mutations enter this route.
export function HomePreview({ account, signedIn, loading, error, refresh }: {
  account: { profile: { display_name: string | null; email: string | null; premium_tier: string | null; premium_until: string | null }; files: import('./data').ReviewFile[] } | null | undefined;
  signedIn: boolean; loading: boolean; error: boolean; refresh: () => void;
}) {
  const plan = reviewPlan(account?.profile ?? null);
  const files = account?.files ?? [];
  const known = !!account;
  const name = account?.profile.display_name?.split(' ')[0] || 'there';
  const used = files.reduce((total, file) => total + (file.size || 0), 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const categories = [
    { kind: 'pdf', label: 'Documents', icon: FileText }, { kind: 'image', label: 'Images', icon: ImageIcon },
    { kind: 'video', label: 'Videos', icon: Film }, { kind: 'audio', label: 'Music', icon: Music },
  ];
  const destination = (screen: ReviewScreen, label: string, className: string, children: ReactNode) =>
    <Button asChild variant="ghost" className={className}><Link to="/mobileapp" search={{ screen }} aria-label={label}>{children}</Link></Button>;
  return <>
    <header className={s.header}>
      <div className={s.brand}><img src={logo} alt="" /><div><strong>Tanyora</strong><small>Cloud for Everyone</small></div></div>
      <div className={s.headerActions}>
        {destination('files', 'Search files', s.iconButton, <Search aria-hidden="true" />)}
        <ReviewNotice title="Notifications" description="Push notifications are available in the Android app, not in this browser preview."><Button aria-label="Notifications" variant="ghost" className={s.iconButton}><Bell aria-hidden="true" /></Button></ReviewNotice>
        {destination('profile', 'Open profile', `${s.iconButton} ${s.avatar}`, known ? name.charAt(0).toUpperCase() : <span>–</span>)}
      </div>
    </header>
    <section className={s.intro}><img src={cloudArt} alt="" width="74" height="74" /><div className={s.greeting}>{greeting}, {name}<Sun aria-hidden="true" /></div><h1>Your files, <span>your space.</span></h1><p>Upload, manage, and share everything easily.</p></section>
    <section className={s.storage} aria-label="Cloud storage">
      <div className={s.storageHeader}><h2><Cloud aria-hidden="true" />Cloud Storage</h2>{destination('profile', 'View profile', s.plan, <><Award aria-hidden="true" />{known ? `${plan.name} Plan` : '—'}<ChevronRight aria-hidden="true" /></>)}</div>
      <p className={s.used}>{known ? 'Unlimited file sharing' : '—'}</p><p className={s.capacity}>{known ? `${formatSize(used)} stored` : 'Storage details unavailable'}</p>
      <div className={s.actions}>{destination('upload', 'Upload & Share', s.upload, <><CloudUpload aria-hidden="true" />Upload &amp; Share<ChevronRight aria-hidden="true" /></>)}</div>
    </section>
    <section className={s.categories} aria-label="File categories">{categories.map(({ kind, label, icon: Icon }) => <Button asChild variant="ghost" className={s.category} key={kind}><Link to="/mobileapp" search={{ screen: 'files', kind: kind as 'pdf' | 'image' | 'video' | 'audio' }} aria-label={`${label}, ${known ? files.filter(f => f.file_type === kind).length : 'unavailable'} files`}><span className={`${s.categoryIcon} ${s[kind as 'pdf' | 'image' | 'video' | 'audio']}`}><Icon aria-hidden="true" /></span><strong>{label}</strong><span className={s.categoryBottom}>{known ? `${files.filter(f => f.file_type === kind).length} files` : '—'}<ChevronRight aria-hidden="true" /></span></Link></Button>)}</section>
    <section className={s.recent}><div className={s.recentHeader}><h2>Recent Files</h2>{destination('files', 'View all files', s.textLink, <>View all<ChevronRight aria-hidden="true" /></>)}</div>
      {!signedIn && !known ? <div className={s.message}><Cloud aria-hidden="true" /><h2>Sign in to view your files</h2><p>Reopen this page after signing in.</p><Button asChild className={s.secondary} variant="outline"><Link to="/auth">Sign in</Link></Button></div> : loading ? <div className={s.message} role="status">Loading your files…</div> : error ? <div className={s.message} role="alert"><p>Could not load your account and files.</p><Button onClick={refresh} variant="outline" className={s.secondary}>Try again</Button></div> : files.length ? <div className={s.fileList}>{files.slice(0, 3).map(file => <ReviewFileRow key={file.id} file={file} compact />)}</div> : <div className={s.message}><CloudUpload aria-hidden="true" /><h2>No files yet</h2>{destination('upload', 'Upload a file', s.secondary, <>Upload a file</>)}</div>}
      {signedIn && known && <Button onClick={refresh} disabled={loading} variant="ghost" className={s.textLink}>Refresh</Button>}
    </section>
    <div className={ref.adSlot}><span className={ref.adBadge}>Ad</span><span>Advertisement</span></div>
  </>;
}