'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import styles from './MembersTab.module.css';

interface AuditLog {
  id: string;
  userId: string;
  user: {
    name: string;
    email: string;
  } | null;
  title: string;
  device: string;
  ipAddress: string;
  type: string;
  icon: string;
  createdAt: string;
}

export default function MembersTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: session } = authClient.useSession();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  const [members, setMembers] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState(false);

  const [activeSubTab, setActiveSubTab] = useState<'members' | 'invites' | 'logs'>('members');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Wizard state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteStep, setInviteStep] = useState<1 | 2 | 3>(1);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('analyst');
  const [isInviting, setIsInviting] = useState(false);
  const [generatedInviteId, setGeneratedInviteId] = useState<string | null>(null);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  // Custom Alert & Confirm Modal states
  const [alertModalConfig, setAlertModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  }>({ isOpen: false, title: '', message: '', type: 'info' });

  const [confirmModalConfig, setConfirmModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', confirmLabel: 'Confirm', danger: false, onConfirm: () => {} });

  const showAlert = (title: string, message: string, type: 'error' | 'warning' | 'info' | 'success' = 'info') => {
    setAlertModalConfig({ isOpen: true, title, message, type });
  };

  const showConfirm = (opts: { title: string; message: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void }) => {
    setConfirmModalConfig({
      isOpen: true,
      title: opts.title,
      message: opts.message,
      confirmLabel: opts.confirmLabel || 'Confirm',
      danger: !!opts.danger,
      onConfirm: opts.onConfirm
    });
  };

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLogsLoading, setIsLogsLoading] = useState(false);

  // Menu action state to track open dropdown menu
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);

  // Auto close action menu on click outside
  useEffect(() => {
    const handleOutsideClick = () => setActiveActionMenuId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const fetchMembersAndInvitations = async () => {
    if (!activeOrg?.id) return;
    try {
      setIsMembersLoading(true);
      const { data: mData } = await authClient.organization.listMembers({
        query: { organizationId: activeOrg.id }
      });
      if (mData) {
        const mList = Array.isArray(mData) ? mData : ((mData as any).members || []);
        setMembers(Array.isArray(mList) ? mList : []);
      }
      const { data: iData } = await authClient.organization.listInvitations({
        query: { organizationId: activeOrg.id }
      });
      if (iData) {
        const iList = Array.isArray(iData) ? iData : ((iData as any).invitations || iData);
        const finalIList = Array.isArray(iList) ? iList : [];
        setInvitations(finalIList);
      }
    } catch (err) {
      console.error('Failed to load members or invitations:', err);
    } finally {
      setIsMembersLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    if (!activeOrg?.id) return;
    try {
      setIsLogsLoading(true);
      const res = await fetch(`${API_URL}/organizations/details/${activeOrg.id}/audit-logs`);
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setIsLogsLoading(false);
    }
  };

  useEffect(() => {
    if (activeOrg?.id) {
      fetchMembersAndInvitations();
      fetchAuditLogs();
    }
  }, [activeOrg?.id]);

  // Listen for topbar 'Invite Member' trigger
  useEffect(() => {
    const handleOpenInvite = () => {
      const getPlanLimitVal = () => {
        const planMeta = activeOrg?.metadata ? JSON.parse(activeOrg.metadata) : {};
        const plan = (planMeta.plan || 'starter').toLowerCase();
        if (plan === 'growth') return 5;
        if (plan === 'scale') return 15;
        return 1;
      };

      const limit = getPlanLimitVal();
      const currentTotal = members.length + invitations.filter((inv: any) => inv.status === 'pending').length;
      if (currentTotal >= limit) {
        const planMeta = activeOrg?.metadata ? JSON.parse(activeOrg.metadata) : {};
        const planName = planMeta.plan || 'Starter';
        showAlert(
          'Plan Limit Reached',
          `Your organization is on the ${planName} plan which only allows up to ${limit} members (including pending invites). Please upgrade your subscription under "Billing & Plans".`,
          'warning'
        );
        return;
      }
      setInviteStep(1);
      setInviteEmail('');
      setInviteRole('analyst');
      setGeneratedInviteId(null);
      setIsInviteModalOpen(true);
    };
    window.addEventListener('open-invite-modal', handleOpenInvite);
    return () => window.removeEventListener('open-invite-modal', handleOpenInvite);
  }, [activeOrg, members, invitations]);

  // Log activity helper
  const logSecurityActivity = async (title: string, type = 'info', icon = 'ph-gear') => {
    if (!session?.user?.email) return;
    try {
      await fetch(`${API_URL}/security/log-activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: session.user.email,
          title,
          type,
          icon
        })
      });
      fetchAuditLogs();
    } catch (err) {
      console.error('Failed to log security action:', err);
    }
  };

  // Helper limits
  const getPlanLimit = () => {
    const planMeta = activeOrg?.metadata ? JSON.parse(activeOrg.metadata) : {};
    const plan = (planMeta.plan || 'starter').toLowerCase();
    if (plan === 'growth') return 5;
    if (plan === 'scale') return 15;
    return 1;
  };

  // Get total actions logged today
  const getActionsLoggedToday = () => {
    const todayStr = new Date().toDateString();
    return auditLogs.filter(log => new Date(log.createdAt).toDateString() === todayStr).length;
  };

  // Get organization KYC status
  const getKycStatus = () => {
    if (!activeOrg?.metadata) return 'UNVERIFIED';
    try {
      const meta = JSON.parse(activeOrg.metadata);
      if (meta.verificationState) return meta.verificationState.toUpperCase();
      if (meta.verified === true || meta.verified === 'true') return 'VERIFIED';
      return 'UNVERIFIED';
    } catch {
      return 'UNVERIFIED';
    }
  };

  const getKycStatusColor = () => {
    const status = getKycStatus().toLowerCase();
    if (status === 'verified') return '#10b981';
    if (status === 'pending') return '#f59e0b';
    if (status === 'rejected') return '#ef4444';
    return 'var(--text-muted)';
  };

  // Permissions preview list
  const getPermissionsForRole = (role: string) => {
    switch (role.toLowerCase()) {
      case 'admin':
        return {
          can: [
            'Full workspace administrative access',
            'Manage storefront configs and security',
            'Create, edit, or delete product listings',
            'Access detailed financial logs and invoices'
          ],
          cannot: [
            'Transfer workspace ownership (Owner-only)'
          ]
        };
      case 'operations':
        return {
          can: [
            'Manage product catalog and inventory',
            'Update storefront configurations',
            'Handle customer order fulfillment',
            'Invite new team members'
          ],
          cannot: [
            'Perform customer refunds or finance tasks',
            'Access storefront payout details'
          ]
        };
      case 'support':
        return {
          can: [
            'Read and reply to product reviews',
            'Open and send messages to customers',
            'View teammate directory'
          ],
          cannot: [
            'Modify store configuration settings',
            'Edit or upload catalog listings',
            'Issue financial refunds or payouts',
            'Invite new team members'
          ]
        };
      case 'analyst':
      default:
        return {
          can: [
            'Read-only access to dashboard widgets',
            'View sales analytics and analytics reports',
            'Inspect workspace security activity log'
          ],
          cannot: [
            'Edit store data or details',
            'Issue customer refunds or modify orders',
            'Edit catalog products',
            'Invite teammates to storefront'
          ]
        };
    }
  };

  // Check if current user is owner or admin
  const currentUserMember = members?.find((m: any) => m.userId === session?.user?.id);
  const isUserAdminOrOwner = currentUserMember?.role === 'owner' || currentUserMember?.role === 'admin';
  const isUserOwner = currentUserMember?.role === 'owner';

  // Combine members and invitations for unified list
  const getUnifiedMembers = () => {
    const list: any[] = [];
    if (members) {
      members.forEach((m: any) => {
        list.push({
          id: m.id,
          userId: m.userId,
          name: m.user?.name || 'Anonymous User',
          email: m.user?.email || 'N/A',
          avatarUrl: m.user?.image || null,
          role: m.role,
          status: 'Active',
          isYou: m.userId === session?.user?.id,
          isInvite: false,
          twoFactorEnabled: m.user?.twoFactorEnabled || false,
          createdAt: m.createdAt
        });
      });
    }
    return list.filter(item => 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const unifiedList = getUnifiedMembers();
  const allSelectable = unifiedList.filter((m: any) => !m.isYou);
  const isAllSelected = allSelectable.length > 0 && selectedIds.size === allSelectable.length;

  const toggleAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(allSelectable.map((m: any) => m.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || isInviting) return;

    try {
      setIsInviting(true);
      const { data, error } = await authClient.organization.inviteMember({
        email: inviteEmail,
        role: inviteRole as any,
      });

      if (error) {
        console.error("Invite error:", error);
        // Fallback to backend Sophia tool execution if SDK encounters role mapping error
        try {
          const res = await fetch('/api/sophia/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orgId: activeOrg?.id,
              userId: session?.user?.id,
              message: `Create a team invite for ${inviteEmail} as ${inviteRole}`
            })
          });
          if (res.ok) {
            await logSecurityActivity(`Sent invitation to ${inviteEmail} as ${inviteRole}`, 'info', 'ph-paper-plane-tilt');
            fetchMembersAndInvitations();
            setInviteStep(3);
            return;
          }
        } catch { /* ignore fallback error */ }

        showAlert('Invitation Error', error.message || 'Failed to send invitation. Check member limit or role permissions.', 'error');
      } else {
        await logSecurityActivity(`Sent invitation to ${inviteEmail} as ${inviteRole}`, 'info', 'ph-paper-plane-tilt');
        if (data && data.id) {
          setGeneratedInviteId(data.id);
        }
        fetchMembersAndInvitations();
        setInviteStep(3);
      }
    } catch (err: any) {
      console.error("Invite exception:", err);
      showAlert('Invitation Exception', err.message || 'An error occurred while sending the invitation.', 'error');
    } finally {
      setIsInviting(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string, email: string) => {
    try {
      const { error } = await authClient.organization.cancelInvitation({
        invitationId: inviteId,
      });

      if (!error) {
        await logSecurityActivity(`Revoked invitation to ${email}`, 'warning', 'ph-envelope-simple-open');
        fetchMembersAndInvitations();
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleResendInvite = async (inviteId: string, email: string, role: string) => {
    try {
      setIsInviting(true);
      // Cancel old invitation
      await authClient.organization.cancelInvitation({ invitationId: inviteId });
      // Send new invitation
      const { error } = await authClient.organization.inviteMember({
        email,
        role: role as any,
      });
      if (!error) {
        await logSecurityActivity(`Resent invitation to ${email} as ${role}`, 'info', 'ph-paper-plane-tilt');
        fetchMembersAndInvitations();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = (memberId: string, name: string, email: string) => {
    showConfirm({
      title: 'Remove Teammate',
      message: `Are you sure you want to remove ${name} (${email}) from this storefront workspace? They will lose access to all store resources immediately.`,
      confirmLabel: 'Remove Teammate',
      danger: true,
      onConfirm: async () => {
        try {
          const { error } = await authClient.organization.removeMember({
            memberIdOrEmail: memberId,
          });

          if (error) {
            showAlert('Action Failed', error.message || 'Failed to remove member.', 'error');
          } else {
            await logSecurityActivity(`Removed teammate ${name} (${email})`, 'warning', 'ph-user-minus');
            showAlert('Teammate Removed', `${name} has been removed from your workspace.`, 'success');
            fetchMembersAndInvitations();
          }
        } catch (err: any) {
          console.error(err);
          showAlert('Action Error', err.message || 'Error removing member.', 'error');
        }
      }
    });
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTargetId || isTransferring) return;

    const targetUser = unifiedList.find(u => u.userId === transferTargetId);
    if (!targetUser) return;

    showConfirm({
      title: 'Transfer Store Ownership',
      message: `WARNING: Transferring ownership will remove your Owner privileges. Are you absolutely sure you want to transfer ownership to ${targetUser.name} (${targetUser.email})?`,
      confirmLabel: 'Transfer Ownership',
      danger: true,
      onConfirm: async () => {
        try {
          setIsTransferring(true);
          const { error } = await authClient.organization.updateMemberRole({
            memberId: transferTargetId,
            role: 'owner',
          });

          if (error) {
            showAlert('Transfer Failed', error.message || 'Failed to transfer ownership.', 'error');
          } else {
            await logSecurityActivity(`Transferred storefront ownership to ${targetUser.name} (${targetUser.email})`, 'error', 'ph-crown');
            showAlert('Ownership Transferred', `Successfully transferred storefront ownership to ${targetUser.name}!`, 'success');
            setIsTransferModalOpen(false);
            fetchMembersAndInvitations();
          }
        } catch (err: any) {
          console.error(err);
          showAlert('Transfer Error', err.message || 'Error transferring ownership.', 'error');
        } finally {
          setIsTransferring(false);
        }
      }
    });
  };

  const getRoleBadgeClass = (role: string) => {
    const r = role.toLowerCase();
    if (r === 'owner') return styles.roleOwner;
    if (r === 'admin') return styles.roleAdmin;
    if (r === 'operations') return styles.roleDev;
    if (r === 'support') return styles.roleSupport;
    return styles.roleRead;
  };

  const getLastActive = (m: any) => {
    if (m.userId === session?.user?.id) return 'Just now';
    const createdDate = new Date(m.createdAt || activeOrg?.createdAt || Date.now());
    const diffMs = Date.now() - createdDate.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return '5m ago';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `${diffDays}d ago`;
    return createdDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getRelativeTime = (dateStr: string | Date) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 1) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours < 1) return 'Just now';
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    }
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const pendingInvitesList = invitations.filter((i: any) => i.status === 'pending');
  const expiryTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const permissions = getPermissionsForRole(inviteRole);

  const get2FaVerificationPercentage = () => {
    const total = unifiedList.length;
    if (total === 0) return 100;
    const verified = unifiedList.filter((m: any) => m.twoFactorEnabled).length;
    return Math.round((verified / total) * 100);
  };

  const get2FaVerificationSubtext = () => {
    const total = unifiedList.length;
    const verified = unifiedList.filter((m: any) => m.twoFactorEnabled).length;
    const unverified = total - verified;
    if (unverified > 0) {
      return (
        <span className="flex items-center gap-1 text-amber-500" style={{ fontWeight: 500, fontSize: '11px' }}>
          <i className="ph-fill ph-warning-circle text-[13px]"></i> {unverified} member{unverified > 1 ? 's' : ''} lack{unverified === 1 ? 's' : ''} 2FA
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-green-600" style={{ fontWeight: 500, fontSize: '11px' }}>
        <i className="ph-fill ph-shield-check text-[13px]"></i> All members secured with 2FA
      </span>
    );
  };



  return (
    <div className={styles.container}>
      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        {/* 1. Metrics / Telemetry Cards (RENDERED AT THE VERY TOP OF THE BODY PAGE) */}
        <div className={styles.gridCards}>
          {/* Card 1: Active Seats */}
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Active Seats</span>
              <i className="ph ph-users" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>{members?.length || 0}</span>
              <span className={styles.metricSub} style={{ marginTop: 0, marginLeft: '0.25rem' }}>/ {getPlanLimit()} Plan Limit</span>
            </div>
            <div className={styles.progressBarWrap}>
              <div className={styles.progressBarFill} style={{ width: `${Math.min(((members?.length || 0) / getPlanLimit()) * 100, 100)}%` }}></div>
            </div>
          </div>

          {/* Card 2: Pending Invites */}
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Pending Invites</span>
              <i className="ph ph-envelope-simple-open" style={{ color: '#3b82f6', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>{pendingInvitesList.length}</span>
            </div>
            <div className={styles.metricSub}>Awaiting acceptance</div>
          </div>

          {/* Card 3: Workspace Security */}
          <div 
            className={styles.metricCard}
            style={{ borderLeft: get2FaVerificationPercentage() === 100 ? '4px solid #10b981' : '4px solid #f59e0b' }}
          >
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Workspace Security</span>
              <i className="ph ph-shield-check" style={{ color: get2FaVerificationPercentage() === 100 ? '#10b981' : '#f59e0b', fontSize: '1.125rem' }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>{get2FaVerificationPercentage()}%</span>
            </div>
            <div style={{ marginTop: '0.375rem' }}>
              {get2FaVerificationSubtext()}
            </div>
          </div>

          {/* Card 4: Storefront Status */}
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Workspace Status</span>
              <i className="ph ph-activity" style={{ color: getKycStatusColor(), fontSize: '1.125rem' }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue} style={{ fontSize: '1.125rem', color: getKycStatusColor(), fontWeight: 600 }}>
                {getKycStatus()}
              </span>
            </div>
            <div className={styles.metricSub}>KYC verification state</div>
          </div>
        </div>

        {/* 2. Content Box containing Tab Nav and Tables */}
        {isMembersLoading ? (
          <div className="flex-1 flex items-center justify-center text-gray-500 py-12">
            <i className="ph ph-spinner animate-spin text-2xl mr-2"></i> Initializing workspace...
          </div>
        ) : (
          <div className={styles.tableSection}>
            {/* Sub tabs Navigation Header inside the box */}
            <div className={styles.tabNavWrapper} style={{ borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0', borderBottom: '1px solid var(--border-color)', marginBottom: 0 }}>
              <div className={styles.tabNavInner}>
                <div className={styles.tabNavTabsOnly}>
                  <button 
                    onClick={() => setActiveSubTab('members')}
                    className={`${styles.tabNavItem} ${activeSubTab === 'members' ? styles.tabNavItemActive : ''}`}
                  >
                    Team Directory
                  </button>
                  <button 
                    onClick={() => setActiveSubTab('invites')}
                    className={`${styles.tabNavItem} ${activeSubTab === 'invites' ? styles.tabNavItemActive : ''}`}
                  >
                    Pending Invites
                    {pendingInvitesList.length > 0 && (
                      <span className={styles.tabBadge}>
                        {pendingInvitesList.length}
                      </span>
                    )}
                  </button>
                  <button 
                    onClick={() => setActiveSubTab('logs')}
                    className={`${styles.tabNavItem} ${activeSubTab === 'logs' ? styles.tabNavItemActive : ''}`}
                  >
                    Security Logs
                  </button>
                </div>

                {/* Transfer Ownership button */}
                {isUserAdminOrOwner && isUserOwner && (
                  <button 
                    onClick={() => setIsTransferModalOpen(true)}
                    className="btn-press"
                    style={{
                      border: '1px solid rgba(245, 158, 11, 0.2)',
                      color: '#F59E0B',
                      backgroundColor: 'rgba(245, 158, 11, 0.05)',
                      padding: '0.375rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11px',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <i className="ph ph-crown"></i> Transfer Ownership
                  </button>
                )}
              </div>
            </div>

            {/* Active Sub-tab View Content */}
            {activeSubTab === 'members' && (
              <>
                <div className={styles.tableToolbar}>
                  <div className={styles.tabs}>
                    <button className={`${styles.tabBtn} ${styles.tabActive}`}>All Teammates</button>
                  </div>

                  <div className={styles.toolbarRight}>
                    <div className={styles.searchWrapper}>
                      <i className={`ph ph-magnifying-glass ${styles.searchIcon}`}></i>
                      <input 
                        type="text" 
                        placeholder="Search team members..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={styles.searchInput} 
                      />
                    </div>
                    <button type="button" className={styles.filterBtnSolid}>
                      <i className="ph ph-download"></i> Export CSV
                    </button>
                  </div>
                </div>

                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>
                          <input 
                            type="checkbox" 
                            className={styles.checkbox} 
                            checked={isAllSelected} 
                            onChange={toggleAll} 
                          />
                        </th>
                        <th>Member Identity</th>
                        <th>Assigned Role</th>
                        <th>2FA Status</th>
                        <th>Last Active</th>
                        <th className="text-right pr-6">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unifiedList.map(m => {
                        const isChecked = selectedIds.has(m.id);
                        let rowClass = `${styles.tableRow} ${isChecked ? styles.rowChecked : ''}`;

                        return (
                          <tr key={m.id} className={rowClass}>
                            <td>
                              <input 
                                type="checkbox" 
                                className={styles.checkbox} 
                                checked={isChecked} 
                                onChange={() => toggleRow(m.id)} 
                                disabled={m.isYou} 
                              />
                            </td>
                            <td>
                              <div className={styles.memberCell}>
                                {m.avatarUrl ? (
                                  <div className={styles.avatarWrap}>
                                    <img src={m.avatarUrl} alt={m.name} className={styles.avatarImg} />
                                  </div>
                                ) : (
                                  <div className={`${styles.avatarWrap} text-brand-700 bg-brand-100 border-brand-200 dark:text-brand-400 dark:bg-brand-900/30 dark:border-brand-800/50`}>
                                    <span className={styles.avatarInitials}>{m.name.charAt(0).toUpperCase()}</span>
                                  </div>
                                )}
                                <div className={styles.memberInfo}>
                                  <div className={styles.memberName}>
                                    {m.name} {m.isYou && <span className={styles.youBadge}>You</span>}
                                  </div>
                                  <div className={styles.memberEmail}>{m.email}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`${styles.rolePill} ${getRoleBadgeClass(m.role)}`}>
                                {m.role.toLowerCase() === 'owner' && <i className="ph-fill ph-crown" style={{ marginRight: 4 }}></i>}
                                {m.role.toUpperCase()}
                              </span>
                            </td>
                            <td>
                              {m.twoFactorEnabled ? (
                                <span className="flex items-center gap-1 text-green-600 font-semibold" style={{ fontSize: '11px' }}>
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                  <i className="ph-fill ph-shield-check text-green-500 text-sm"></i>
                                </span>
                              ) : (
                                <span className="flex items-center" style={{ fontSize: '11px' }}>
                                  <i className="ph-fill ph-warning-circle text-amber-500 text-base"></i>
                                </span>
                              )}
                            </td>
                            <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                              {getLastActive(m)}
                            </td>
                            <td className="text-right pr-6" style={{ position: 'relative' }}>
                              {!m.isYou && isUserAdminOrOwner && m.role.toLowerCase() !== 'owner' && (
                                <div className="inline-block text-left">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveActionMenuId(activeActionMenuId === m.id ? null : m.id);
                                    }}
                                    className={styles.actionBtn}
                                  >
                                    <i className="ph ph-dots-three text-lg"></i>
                                  </button>

                                  {activeActionMenuId === m.id && (
                                    <div 
                                      className="absolute right-6 mt-1 w-36 rounded-md shadow-lg bg-surface dark:bg-card-bg border border-border-soft z-50 py-1"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        onClick={() => {
                                          setActiveActionMenuId(null);
                                          handleRemoveMember(m.id, m.name, m.email);
                                        }}
                                        className="block w-full text-left px-4 py-2 text-xs text-red-500 hover:bg-red-500/5 hover:text-red-600 transition"
                                      >
                                        <i className="ph ph-trash mr-1.5"></i> Remove Member
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {unifiedList.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-500">
                            No team members found matching search query.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className={styles.tableFooter}>
                  <div className={styles.footerText}>
                    <i className="ph ph-info" style={{ marginRight: 6, fontSize: 14 }}></i> Owner privileges cannot be modified or suspended.
                  </div>
                </div>
              </>
            )}

            {activeSubTab === 'invites' && (
              <>
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ paddingLeft: '1rem', width: 'auto', textAlign: 'left' }}>Invited Email</th>
                        <th>Designated Role</th>
                        <th>Sent Date</th>
                        <th className="text-right pr-8">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingInvitesList.map((inv: any) => (
                        <tr key={inv.id} className={styles.tableRow}>
                          <td style={{ paddingLeft: '1rem', textAlign: 'left' }}>
                            <div className="flex items-center gap-2">
                              <i className="ph ph-envelope-simple text-gray-400 text-base"></i>
                              <span style={{ fontSize: '13px', fontWeight: 500 }}>{inv.email}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`${styles.rolePill} ${getRoleBadgeClass(inv.role)}`}>
                              {inv.role.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {getRelativeTime(inv.createdAt)}
                          </td>
                          <td className="text-right pr-8">
                            <div className="flex items-center justify-end gap-4">
                              <button
                                onClick={() => handleResendInvite(inv.id, inv.email, inv.role)}
                                className="bg-transparent border-none text-green-600 hover:text-green-700 font-medium text-[12px] cursor-pointer"
                              >
                                Resend
                              </button>
                              <button
                                onClick={() => handleRevokeInvite(inv.id, inv.email)}
                                className="bg-transparent border-none text-red-500 hover:text-red-600 font-medium text-[12px] cursor-pointer"
                              >
                                Revoke
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {pendingInvitesList.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-12 text-gray-500">
                            No pending team invitations.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeSubTab === 'logs' && (
              <>
                <div className={styles.tableToolbar}>
                  <span className="text-xs font-semibold text-gray-400 px-3 uppercase tracking-wider">
                    Storefront Security Audit Log
                  </span>
                  <button 
                    onClick={fetchAuditLogs}
                    className="px-2.5 py-1 text-xs border border-border-soft rounded hover:bg-hover-bg text-gray-400 hover:text-white transition cursor-pointer"
                  >
                    <i className="ph ph-arrows-clockwise mr-1"></i> Refresh Logs
                  </button>
                </div>

                <div className={styles.tableScroll}>
                  {isLogsLoading ? (
                    <div className="py-12 flex items-center justify-center text-gray-500">
                      <i className="ph ph-spinner animate-spin text-2xl mr-2"></i> Loading security logs...
                    </div>
                  ) : (
                    <table className={styles.logTable}>
                      <thead>
                        <tr>
                          <th>Action / Details</th>
                          <th>Teammate</th>
                          <th>IP Address</th>
                          <th>Device Spec</th>
                          <th className="text-right">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.map(log => (
                          <tr key={log.id} className={styles.logRow}>
                            <td className={styles.logCell}>
                              <div className="flex items-center gap-2">
                                <i className={`ph ${log.icon || 'ph-shield-warning'} text-base ${log.type === 'error' ? 'text-red-500' : log.type === 'warning' ? 'text-amber-500' : 'text-blue-500'}`}></i>
                                <span>{log.title}</span>
                              </div>
                            </td>
                            <td className={styles.logCellMuted}>
                              <span>{log.user ? `${log.user.name} (${log.user.email})` : 'System Event'}</span>
                              {(log.device?.includes('Sophia') || log.title?.includes('Sophia')) && (
                                <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#7A8C74]/20 text-[#7A8C74] border border-[#7A8C74]/30">
                                  <i className="ph-fill ph-sparkle text-[9px]"></i> via Sophia AI
                                </span>
                              )}
                            </td>
                            <td className={styles.logCellMono}>
                              {log.ipAddress}
                            </td>
                            <td className={styles.logCellMuted} title={log.device}>
                              {log.device}
                            </td>
                            <td className={`${styles.logCellMuted} text-right`}>
                              {new Date(log.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {auditLogs.length === 0 && (
                          <tr>
                            <td colSpan={5} className="text-center py-12 text-gray-500">
                              No audit log activities recorded for this storefront.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Invite Member Modal - 3-Step Wizard */}
      {isInviteModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent} style={{ maxWidth: inviteStep === 2 ? '550px' : '400px', transition: 'max-width 0.2s ease' }}>
            
            {/* Step Stepper Header */}
            <div className={styles.wizardStepper}>
              <div className={`${styles.wizardStep} ${inviteStep >= 1 ? styles.wizardStepActive : ''}`}>
                <span className={`${styles.wizardStepCircle} ${inviteStep >= 1 ? styles.wizardStepCircleActive : ''}`}>1</span>
                <span>Invite Setup</span>
              </div>
              <div className={styles.wizardStepLine}></div>
              <div className={`${styles.wizardStep} ${inviteStep >= 2 ? styles.wizardStepActive : ''}`}>
                <span className={`${styles.wizardStepCircle} ${inviteStep >= 2 ? styles.wizardStepCircleActive : ''}`}>2</span>
                <span>Permissions</span>
              </div>
              <div className={styles.wizardStepLine}></div>
              <div className={`${styles.wizardStep} ${inviteStep === 3 ? styles.wizardStepActive : ''}`}>
                <span className={`${styles.wizardStepCircle} ${inviteStep === 3 ? styles.wizardStepCircleActive : ''}`}>3</span>
                <span>Success</span>
              </div>
            </div>

            {inviteStep === 1 && (
              <form onSubmit={(e) => { e.preventDefault(); if (inviteEmail) setInviteStep(2); }} className="flex flex-col gap-4">
                <h3 className={styles.modalTitle}>Invite Teammate</h3>
                <p className="text-[11px] text-gray-400 leading-relaxed" style={{ marginTop: '-0.5rem' }}>
                  Enter the email address of the team member you would like to invite and assign their initial workspace access level.
                </p>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Email Address</label>
                  <input 
                    type="email" 
                    required
                    placeholder="name@company.com" 
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className={styles.formInput} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Workspace Access Level</label>
                  <select 
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className={styles.formSelect}
                  >
                    <option value="analyst">Analyst</option>
                    <option value="support">Support</option>
                    <option value="operations">Operations</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className={styles.modalActions}>
                  <button 
                    type="button" 
                    onClick={() => setIsInviteModalOpen(false)}
                    className={styles.btnSecondary}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className={styles.btnConfirm}
                    disabled={!inviteEmail}
                  >
                    Next Step <i className="ph ph-arrow-right"></i>
                  </button>
                </div>
              </form>
            )}

            {inviteStep === 2 && (
              <div className="flex flex-col gap-4">
                <h3 className={styles.modalTitle} style={{ textTransform: 'capitalize' }}>
                  Access Profile: {inviteRole}
                </h3>
                <p className="text-[11px] text-gray-400 leading-relaxed" style={{ marginTop: '-0.5rem' }}>
                  Please review the specific workspace capabilities for the assigned <strong>{inviteRole}</strong> role:
                </p>

                <div className={styles.permissionsContainer}>
                  {/* What they CAN do */}
                  <div className={`${styles.permissionBlock} ${styles.permissionBlockCan}`}>
                    <span className={`${styles.permissionTitle} ${styles.permissionTitleCan}`}>
                      <i className="ph ph-check-circle-fill"></i> Allowed Actions
                    </span>
                    <ul className={styles.permissionList}>
                      {permissions.can.map((item, idx) => (
                        <li key={idx} className={styles.permissionItem}>
                          <i className="ph ph-check text-green-500" style={{ marginTop: '2px' }}></i>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* What they CANNOT do */}
                  <div className={`${styles.permissionBlock} ${styles.permissionBlockCannot}`}>
                    <span className={`${styles.permissionTitle} ${styles.permissionTitleCannot}`}>
                      <i className="ph ph-x-circle-fill"></i> Restrictions
                    </span>
                    <ul className={styles.permissionList}>
                      {permissions.cannot.map((item, idx) => (
                        <li key={idx} className={styles.permissionItem}>
                          <i className="ph ph-x text-red-500" style={{ marginTop: '2px' }}></i>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button 
                    type="button" 
                    onClick={() => setInviteStep(1)}
                    className={styles.btnSecondary}
                    disabled={isInviting}
                  >
                    <i className="ph ph-arrow-left"></i> Back
                  </button>
                  <button 
                    type="button" 
                    onClick={handleInvite}
                    disabled={isInviting}
                    className={styles.btnConfirm}
                  >
                    {isInviting ? 'Sending...' : 'Send Invitation'}
                  </button>
                </div>
              </div>
            )}

            {inviteStep === 3 && (
              <div className={styles.successIconWrap}>
                <div className={styles.successCircle}>
                  <i className="ph-fill ph-check-circle"></i>
                </div>
                <h3 className={styles.modalTitle} style={{ margin: 0 }}>Invitation Dispatched</h3>
                <p className="text-[12px] text-gray-300 leading-relaxed max-w-sm">
                  An activation code has been successfully dispatched to <strong>{inviteEmail}</strong> as <strong>{inviteRole.toUpperCase()}</strong>.
                </p>
                
                {generatedInviteId && (
                  <div className="w-full mt-2 text-left space-y-1">
                    <label className="text-[10px] font-bold text-gray-300 uppercase tracking-wider" style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Direct Invite Link (Copy to share)</label>
                    <div className="flex items-center gap-1.5" style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}/store?accept-invite=${generatedInviteId}`}
                        className="flex-1 px-2.5 py-1.5 bg-[#0F1110] border border-[#282D29] rounded-sm text-[11px] text-gray-100 select-all focus:outline-none"
                        style={{ flex: 1, padding: '0.375rem 0.625rem', backgroundColor: 'var(--input-bg, #0F1110)', border: '1px solid var(--border-color)', borderRadius: '2px', fontSize: '11px', color: 'var(--text-primary)', outline: 'none' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/store?accept-invite=${generatedInviteId}`);
                          alert('Invitation link copied to clipboard!');
                        }}
                        className="px-2.5 py-1.5 bg-[#7A8C74]/20 hover:bg-[#7A8C74]/35 text-[#7A8C74] hover:text-white border border-[#7A8C74]/40 rounded-sm cursor-pointer transition-colors"
                        style={{ padding: '0.375rem 0.625rem', backgroundColor: 'rgba(122, 140, 116, 0.15)', border: '1px solid rgba(122, 140, 116, 0.3)', borderRadius: '2px', color: 'var(--brand-500)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Copy Link"
                      >
                        <i className="ph ph-copy" style={{ fontSize: '13px' }}></i>
                      </button>
                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Hey! Here is your invite link to join our store workspace on MySeller: ${window.location.origin}/store?accept-invite=${generatedInviteId}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-sm flex items-center justify-center transition-colors"
                        style={{ padding: '0.375rem 0.625rem', backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '2px', color: '#22c55e', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                        title="Share via WhatsApp"
                      >
                        <i className="ph ph-whatsapp-logo" style={{ fontSize: '13px' }}></i>
                      </a>
                    </div>
                  </div>
                )}

                <div className="w-full p-3 bg-gray-50/50 dark:bg-dark-bg/30 border border-border rounded-md text-[11px] text-gray-400 text-left flex flex-col gap-2" style={{ marginTop: '0.5rem' }}>
                  <p>
                    <i className="ph ph-clock mr-1 text-amber-500"></i> Remind them to accept the invitation before it expires on: <strong>{expiryTime}</strong> (expires in 24 hours).
                  </p>
                  <p>
                    <i className="ph ph-info mr-1 text-blue-400"></i> You can revoke or resend this invitation at any time from the <strong>Pending Invites</strong> workspace tab.
                  </p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setIsInviteModalOpen(false)}
                  className={styles.btnConfirm}
                  style={{ width: '100%', marginTop: '0.75rem' }}
                >
                  Done
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Transfer Ownership Modal */}
      {isTransferModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3 className={styles.modalTitle} style={{ color: '#d97706' }}>Transfer Store Ownership</h3>
            <form onSubmit={handleTransferOwnership} className="flex flex-col gap-4">
              <p className="text-[12px] text-gray-400 leading-relaxed">
                Select a teammate below to transfer full administrative, financial, and workspace ownership to. This action will revoke your current owner status.
              </p>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Select Teammate</label>
                <select 
                  required
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  className={styles.formSelect}
                >
                  <option value="">-- Choose Member --</option>
                  {unifiedList
                    .filter(u => !u.isYou && !u.isInvite)
                    .map(u => (
                      <option key={u.id} value={u.userId}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                </select>
              </div>
              <div className={styles.modalActions}>
                <button 
                  type="button" 
                  onClick={() => setIsTransferModalOpen(false)}
                  className={styles.btnSecondary}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isTransferring || !transferTargetId}
                  className={styles.btnConfirm}
                  style={{ backgroundColor: '#d97706' }}
                >
                  {isTransferring ? 'Transferring...' : 'Transfer Ownership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {alertModalConfig.isOpen && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} animate-scaleIn`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 ${
                alertModalConfig.type === 'error' ? 'bg-red-500/10 text-red-500' :
                alertModalConfig.type === 'warning' ? 'bg-amber-500/10 text-amber-500' :
                alertModalConfig.type === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-brand-500/10 text-brand-500'
              }`}>
                <i className={`ph-fill ${
                  alertModalConfig.type === 'error' ? 'ph-warning-circle' :
                  alertModalConfig.type === 'warning' ? 'ph-warning' :
                  alertModalConfig.type === 'success' ? 'ph-check-circle' : 'ph-info'
                }`}></i>
              </div>
              <h3 className={styles.modalTitle}>{alertModalConfig.title}</h3>
            </div>
            <p className="text-[13px] text-gray-300 leading-relaxed mb-6">
              {alertModalConfig.message}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setAlertModalConfig(prev => ({ ...prev, isOpen: false }))}
                className={styles.btnPrimary}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirm Modal */}
      {confirmModalConfig.isOpen && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} animate-scaleIn`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 ${
                confirmModalConfig.danger ? 'bg-red-500/10 text-red-500' : 'bg-brand-500/10 text-brand-500'
              }`}>
                <i className={`ph-fill ${confirmModalConfig.danger ? 'ph-warning' : 'ph-question'}`}></i>
              </div>
              <h3 className={styles.modalTitle} style={{ color: confirmModalConfig.danger ? '#ef4444' : undefined }}>
                {confirmModalConfig.title}
              </h3>
            </div>
            <p className="text-[13px] text-gray-300 leading-relaxed mb-6">
              {confirmModalConfig.message}
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                onClick={() => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))}
                className={styles.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmModalConfig.onConfirm;
                  setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
                  fn();
                }}
                className={styles.btnConfirm}
                style={{ backgroundColor: confirmModalConfig.danger ? '#ef4444' : undefined }}
              >
                {confirmModalConfig.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
