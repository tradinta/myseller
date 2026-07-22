import { authClient } from "./auth-client";

/**
 * Logs a dashboard activity to the organization's audit/activity log.
 * @param title The description of the activity (e.g. "Listed a new item: Apple Watch")
 * @param type The type of log ('info', 'success', 'warning', 'danger')
 * @param icon The Phosphor icon class associated with this action (e.g. 'ph-plus')
 */
export async function logActivity(title: string, type: string = 'info', icon: string = 'ph-gear') {
  try {
    const sessionRes = await authClient.getSession();
    const email = sessionRes?.data?.user?.email;
    if (!email) {
      console.warn('Cannot log activity: No active session/email found');
      return;
    }

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    await fetch(`${API_URL}/security/log-activity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        title,
        type,
        icon
      })
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
