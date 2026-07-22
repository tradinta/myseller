'use client';

import { redirect } from 'next/navigation';

export default function InboxLegacyPage() {
  redirect('/store/messages');
}
