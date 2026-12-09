import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  GitBranch,
  Users,
  ChevronDown,
  RefreshCw,
  Briefcase,
  UserCheck,
  Shield,
  Layers,
  ArrowDown,
  Edit3,
  X,
  CheckCircle2,
  Plus,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Award,
  TrendingUp,
  AlertCircle,
  Search,
  Filter,
  UserPlus,
  FolderPlus,
  ArrowRightLeft,
  Star,
  Building2,
  Check,
  RotateCcw
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToCsv, exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

export interface DeptMemberNode {
  id: string;
  employeeId?: string;
  name: string;
  designation: string;
  email: string;
  phone?: string;
  attendanceToday: 'Present' | 'On Leave' | 'Remote' | 'In Field';
  status?: string;
  workloadScore?: number;
  monthlyTarget?: number;
  actualAchievement?: number;
  dealsClosedCount?: number;
  activeTasksCount?: number;
  reportingManager?: string;
  directReports?: DeptMemberNode[];
  teamName?: string;
}

export interface DeptTeamLeaderNode {
  id?: string;
  employeeId?: string;
  name: string;
  designation: string;
  email?: string;
  phone?: string;
  rating?: string;
  status?: string;
}

export interface DeptTeamNode {
  id: string;
  code?: string;
  name: string;
  budget?: string;
  target?: string;
  pipeline?: string;
  activeAccounts?: number;
  leader?: DeptTeamLeaderNode;
  members: DeptMemberNode[];
}

export interface DeptHeadNode {
  id?: string;
  employeeId?: string;
  name: string;
  role?: string;
  designation: string;
  email: string;
  phone?: string;
  location?: string;
  status: string;
  annualQuota?: string;
  achievementRate?: string;
  directReportsCount?: number;
  totalHeadcount?: number;
}

export const DeptHierarchyPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [hierarchy, setHierarchy] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Confirmation Hook
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  // Modals state
  const [isReassignModalOpen, setIsReassignModalOpen] = useState<boolean>(false);
  const [reassignMemberId, setReassignMemberId] = useState<string>('');
  const [reassignTargetTeam, setReassignTargetTeam] = useState<string>('');

  const [isHeadModalOpen, setIsHeadModalOpen] = useState<boolean>(false);
  const [headForm, setHeadForm] = useState<Partial<DeptHeadNode>>({});

  const [isTeamModalOpen, setIsTeamModalOpen] = useState<boolean>(false);
  const [teamModalMode, setTeamModalMode] = useState<'add' | 'edit'>('add');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [teamForm, setTeamForm] = useState<Partial<DeptTeamNode>>({
    name: '',
    code: '',
    budget: '$1,500,000',
    target: '$1,800,000',
    pipeline: '$1,100,000',
    activeAccounts: 20,
    leader: {
      name: 'Marcus Sterling',
      designation: 'Regional Commercial Lead',
      email: 'dept.head@acme.com',
      phone: '+1 (555) 019-2834',
      rating: '4.9',
      status: 'Active'
    }
  });

  const [isMemberModalOpen, setIsMemberModalOpen] = useState<boolean>(false);
  const [memberModalMode, setMemberModalMode] = useState<'add' | 'edit' | 'add_sub_report'>('add');
  const [targetTeamForMember, setTargetTeamForMember] = useState<string>('');
  const [parentMemberIdForSubReport, setParentMemberIdForSubReport] = useState<string>('');
  const [memberForm, setMemberForm] = useState<Partial<DeptMemberNode>>({
    name: '',
    designation: 'Account Executive',
    employeeId: '',
    email: '',
    phone: '+1 (555) 014-8800',
    attendanceToday: 'Present',
    status: 'Active',
    workloadScore: 75,
    monthlyTarget: 100000,
    actualAchievement: 85000,
    dealsClosedCount: 3,
    activeTasksCount: 2
  });

  const [isSaving, setIsSaving] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadHierarchy = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await departmentApi.getHierarchy(deptName, tenantId);
      setHierarchy(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load department hierarchy.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHierarchy();
  }, [deptName, tenantId]);

  const head: DeptHeadNode | null = hierarchy?.head || null;
  const teams: DeptTeamNode[] = hierarchy?.teams || [];

  const allMembers: (DeptMemberNode & { teamName: string; teamId: string })[] = useMemo(() => {
    const list: (DeptMemberNode & { teamName: string; teamId: string })[] = [];
    teams.forEach(t => {
      (t.members || []).forEach(m => {
        list.push({ ...m, teamName: t.name, teamId: t.id });
        if (m.directReports && m.directReports.length > 0) {
          m.directReports.forEach(sub => {
            list.push({ ...sub, teamName: `${t.name} (Sub-unit)`, teamId: t.id });
          });
        }
      });
    });
    return list;
  }, [teams]);

  // Overall Statistics Calculation
  const totalHeadcount = (head ? 1 : 0) + teams.reduce((acc, t) => acc + (t.leader ? 1 : 0) + (t.members?.length || 0), 0);
  const presentCount = (head?.status === 'Active' ? 1 : 0) + teams.reduce((acc, t) => {
    const mems = t.members || [];
    return acc + (t.leader?.status === 'Active' ? 1 : 0) + mems.filter(m => m.attendanceToday === 'Present').length;
  }, 0);
  const onLeaveCount = teams.reduce((acc, t) => {
    const mems = t.members || [];
    return acc + mems.filter(m => m.attendanceToday === 'On Leave').length;
  }, 0);

  // Filtered Teams based on search and status
  const filteredTeams = useMemo(() => {
    return teams.map(team => {
      const teamMatchesQuery = team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (team.code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (team.leader?.name || '').toLowerCase().includes(searchQuery.toLowerCase());

      const filteredMembers = (team.members || []).filter(m => {
        const matchesQuery = teamMatchesQuery ||
          m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.designation.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.employeeId || '').toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus = statusFilter === 'ALL' || m.attendanceToday === statusFilter;
        return matchesQuery && matchesStatus;
      });

      return {
        ...team,
        filteredMembers,
        isMatched: teamMatchesQuery || filteredMembers.length > 0
      };
    }).filter(t => t.isMatched || !searchQuery);
  }, [teams, searchQuery, statusFilter]);

  // Save changes to backend and state
  const persistHierarchy = async (updatedHierarchy: any, successMsg: string) => {
    try {
      setIsSaving(true);
      setHierarchy(updatedHierarchy);
      await departmentApi.updateHierarchy(updatedHierarchy, deptName, tenantId);
      showToast(successMsg);
    } catch (err: any) {
      showToast(err.message || 'Error updating hierarchy');
    } finally {
      setIsSaving(false);
    }
  };

  // ==========================================
  // EXPORTS (CSV, Excel, PDF)
  // ==========================================
  const handleExportCsv = () => {
    const headers = [
      'Hierarchy Level',
      'Team / Divisional Unit',
      'Employee ID',
      'Name',
      'Designation / Role',
      'Email Address',
      'Phone Number',
      'Reporting Manager',
      'Attendance / Status',
      'Workload Capacity (%)',
      'Target / Quota ($)',
      'Closed Deals'
    ];
    const rows: (string | number)[][] = [];

    if (head) {
      rows.push([
        'Tier 1: Department Head',
        deptName,
        head.employeeId || 'EMP-1001',
        head.name || 'Marcus Sterling',
        head.designation || 'Executive Department Director',
        head.email || 'dept.head@acme.com',
        head.phone || '+1 (555) 019-2834',
        'Executive Board / CEO',
        head.status || 'Active',
        '100%',
        head.annualQuota || '$4,500,000',
        'N/A'
      ]);
    }

    teams.forEach(t => {
      if (t.leader) {
        rows.push([
          'Tier 2: Team Leader',
          t.name,
          t.leader.employeeId || 'EMP-2004',
          t.leader.name,
          t.leader.designation,
          t.leader.email || 'dept.head@acme.com',
          t.leader.phone || '+1 (555) 019-2834',
          head?.name || 'Department Head',
          t.leader.status || 'Active',
          '85%',
          t.target || '$2,200,000',
          'Lead'
        ]);
      }
      (t.members || []).forEach(m => {
        rows.push([
          'Tier 3: Team Member',
          t.name,
          m.employeeId || 'EMP-7041',
          m.name,
          m.designation,
          m.email,
          m.phone || '+1 (555) 014-8800',
          m.reportingManager || t.leader?.name || 'Team Lead',
          m.attendanceToday || 'Present',
          `${m.workloadScore || 75}%`,
          `$${(m.monthlyTarget || 100000).toLocaleString()}`,
          m.dealsClosedCount || 0
        ]);

        (m.directReports || []).forEach(sub => {
          rows.push([
            'Tier 4: Subordinate Member',
            `${t.name} (Direct)`,
            sub.employeeId || 'EMP-9001',
            sub.name,
            sub.designation,
            sub.email,
            sub.phone || '+1 (555) 014-9900',
            m.name,
            sub.attendanceToday || 'Present',
            `${sub.workloadScore || 65}%`,
            `$${(sub.monthlyTarget || 60000).toLocaleString()}`,
            sub.dealsClosedCount || 0
          ]);
        });
      });
    });

    exportToCsv(`Department_Hierarchy_${deptName.replace(/\s+/g, '_')}.csv`, headers, rows);
    showToast('Department hierarchy CSV log exported successfully.');
  };

  const handleExportExcel = () => {
    const headers = ['Level / Role', 'Team / Scope', 'ID', 'Name', 'Designation', 'Email', 'Phone', 'Attendance', 'Target'];
    const rows: (string | number)[][] = [];

    if (head) {
      rows.push(['Department Head', deptName, head.employeeId || 'EMP-1001', head.name, head.designation, head.email, head.phone || '', head.status, head.annualQuota || '$4.5M']);
    }

    teams.forEach(t => {
      if (t.leader) {
        rows.push(['Team Leader', t.name, t.leader.employeeId || 'EMP-2004', t.leader.name, t.leader.designation, t.leader.email || '', t.leader.phone || '', 'Active', t.target || '$2.2M']);
      }
      (t.members || []).forEach(m => {
        rows.push(['Member', t.name, m.employeeId || 'EMP-7041', m.name, m.designation, m.email, m.phone || '', m.attendanceToday, `$${(m.monthlyTarget || 100000).toLocaleString()}`]);
      });
    });

    exportToExcel(`Department_Hierarchy_${deptName.replace(/\s+/g, '_')}.xlsx`, headers, rows);
    showToast('Department hierarchy Excel sheet generated.');
  };

  const handleExportPdf = () => {
    const headers = ['Role', 'Team', 'Name', 'Designation', 'Email', 'Status'];
    const rows: (string | number)[][] = [];

    if (head) {
      rows.push(['Dept Head', deptName, head.name, head.designation, head.email, head.status]);
    }

    teams.forEach(t => {
      if (t.leader) {
        rows.push(['Lead', t.name, t.leader.name, t.leader.designation, t.leader.email || '', 'Active']);
      }
      (t.members || []).forEach(m => {
        rows.push(['Member', t.name, m.name, m.designation, m.email, m.attendanceToday]);
      });
    });

    exportToPdf(
      'Department Organizational Hierarchy & Reporting Lines',
      `Department: ${deptName} | Total Headcount: ${totalHeadcount}`,
      headers,
      rows,
      `Department_Hierarchy_${deptName.replace(/\s+/g, '_')}.pdf`
    );
    showToast('Executive PDF hierarchy report downloaded.');
  };

  // ==========================================
  // REASSIGN MODAL (USER SCREENSHOT MODAL)
  // ==========================================
  const handleOpenReassignModal = (memberId?: string) => {
    if (allMembers.length > 0) {
      const defaultId = memberId || allMembers[0].id;
      setReassignMemberId(defaultId);
      const member = allMembers.find(m => m.id === defaultId);
      setReassignTargetTeam(member?.teamName || teams[0]?.name || 'Enterprise Commercial Accounts');
    }
    setIsReassignModalOpen(true);
  };

  const handleSaveReassignment = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = allMembers.find(m => m.id === reassignMemberId);
    if (!member) return;

    // Two-step verification dialog
    const confirmed = await confirm({
      title: 'Confirm Reporting Hierarchy Reassignment',
      description: `Are you sure you want to proceed with reassigning ${member.name} (${member.designation}) to "${reassignTargetTeam}"?`,
      confirmLabel: 'Proceed & Reassign',
      cancelLabel: 'Cancel',
      variant: 'warning',
      consequence: 'Reporting lines, active quota allocation, and departmental approvals will immediately shift to the target unit.'
    });

    if (!confirmed) return;

    // Execute reassignment
    const newTeams = teams.map(t => ({
      ...t,
      members: (t.members || []).filter(m => m.id !== member.id)
    }));

    const destTeam = newTeams.find(t => t.name === reassignTargetTeam || t.id === reassignTargetTeam);
    if (destTeam) {
      destTeam.members.push({
        ...member,
        reportingManager: destTeam.leader?.name || destTeam.name
      });
    }

    await persistHierarchy({ ...hierarchy, teams: newTeams }, `Reassigned ${member.name} to ${reassignTargetTeam}.`);
    setIsReassignModalOpen(false);
  };

  // ==========================================
  // DEPARTMENT HEAD EDIT MODAL
  // ==========================================
  const handleOpenEditHead = () => {
    if (head) {
      setHeadForm({ ...head });
      setIsHeadModalOpen(true);
    }
  };

  const handleSaveHead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headForm.name) return;

    const updatedHead = { ...head, ...headForm };
    await persistHierarchy({ ...hierarchy, head: updatedHead }, 'Department executive head profile updated.');
    setIsHeadModalOpen(false);
  };

  // ==========================================
  // DIVISIONAL UNIT ADD / EDIT MODAL
  // ==========================================
  const handleOpenAddTeam = () => {
    setTeamModalMode('add');
    setSelectedTeamId('');
    setTeamForm({
      name: '',
      code: `DIV-UNIT-0${teams.length + 1}`,
      budget: '$1,500,000',
      target: '$1,800,000',
      pipeline: '$1,100,000',
      activeAccounts: 20,
      leader: {
        name: 'Marcus Sterling',
        designation: 'Regional Commercial Lead',
        email: 'dept.head@acme.com',
        phone: '+1 (555) 019-2834',
        rating: '4.9',
        status: 'Active'
      }
    });
    setIsTeamModalOpen(true);
  };

  const handleOpenEditTeam = (team: DeptTeamNode) => {
    setTeamModalMode('edit');
    setSelectedTeamId(team.id);
    setTeamForm({
      name: team.name,
      code: team.code || 'DIV-COMM-01',
      budget: team.budget || '$1,800,000',
      target: team.target || '$2,200,000',
      pipeline: team.pipeline || '$1,450,000',
      activeAccounts: team.activeAccounts || 38,
      leader: team.leader || {
        name: 'Marcus Sterling',
        designation: 'Regional Commercial Lead',
        email: 'dept.head@acme.com',
        phone: '+1 (555) 019-2834',
        rating: '4.9',
        status: 'Active'
      }
    });
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamForm.name) return;

    if (teamModalMode === 'add') {
      const newTeam: DeptTeamNode = {
        id: `div-team-${Date.now()}`,
        code: teamForm.code || `DIV-UNIT-0${teams.length + 1}`,
        name: teamForm.name,
        budget: teamForm.budget || '$1,500,000',
        target: teamForm.target || '$1,800,000',
        pipeline: teamForm.pipeline || '$1,100,000',
        activeAccounts: Number(teamForm.activeAccounts) || 20,
        leader: teamForm.leader as DeptTeamLeaderNode,
        members: []
      };
      await persistHierarchy({ ...hierarchy, teams: [...teams, newTeam] }, `Created new divisional unit "${newTeam.name}".`);
    } else {
      const updatedTeams = teams.map(t => {
        if (t.id === selectedTeamId) {
          return {
            ...t,
            name: teamForm.name || t.name,
            code: teamForm.code || t.code,
            budget: teamForm.budget || t.budget,
            target: teamForm.target || t.target,
            pipeline: teamForm.pipeline || t.pipeline,
            activeAccounts: Number(teamForm.activeAccounts) || t.activeAccounts,
            leader: teamForm.leader as DeptTeamLeaderNode
          };
        }
        return t;
      });
      await persistHierarchy({ ...hierarchy, teams: updatedTeams }, `Updated divisional unit "${teamForm.name}".`);
    }
    setIsTeamModalOpen(false);
  };

  const handleDeleteTeam = async (team: DeptTeamNode) => {
    const confirmed = await confirm({
      title: 'Confirm Divisional Unit Removal',
      description: `Are you sure you want to proceed with deleting the divisional unit "${team.name}"?`,
      confirmLabel: 'Proceed & Remove Unit',
      cancelLabel: 'Cancel',
      variant: 'danger',
      consequence: `This unit currently holds ${team.members?.length || 0} assigned members. Their reporting lines will need re-assignment.`
    });

    if (!confirmed) return;

    const remainingTeams = teams.filter(t => t.id !== team.id);
    await persistHierarchy({ ...hierarchy, teams: remainingTeams }, `Divisional unit "${team.name}" removed.`);
  };

  // ==========================================
  // TEAM MEMBER ADD / EDIT / SUB-REPORT MODAL
  // ==========================================
  const handleOpenAddMember = (teamId: string) => {
    setMemberModalMode('add');
    setTargetTeamForMember(teamId);
    setParentMemberIdForSubReport('');
    setMemberForm({
      name: '',
      designation: 'Account Executive',
      employeeId: `EMP-${Math.floor(7000 + Math.random() * 1000)}`,
      email: '',
      phone: '+1 (555) 014-8800',
      attendanceToday: 'Present',
      status: 'Active',
      workloadScore: 75,
      monthlyTarget: 100000,
      actualAchievement: 85000,
      dealsClosedCount: 3,
      activeTasksCount: 2
    });
    setIsMemberModalOpen(true);
  };

  const handleOpenEditMember = (member: DeptMemberNode, teamId: string) => {
    setMemberModalMode('edit');
    setTargetTeamForMember(teamId);
    setMemberForm({ ...member });
    setIsMemberModalOpen(true);
  };

  const handleOpenAddSubReport = (parentMember: DeptMemberNode, teamId: string) => {
    setMemberModalMode('add_sub_report');
    setTargetTeamForMember(teamId);
    setParentMemberIdForSubReport(parentMember.id);
    setMemberForm({
      name: '',
      designation: 'Associate SDR',
      employeeId: `EMP-${Math.floor(9000 + Math.random() * 999)}`,
      email: '',
      phone: '+1 (555) 014-9900',
      attendanceToday: 'Present',
      status: 'Active',
      workloadScore: 65,
      monthlyTarget: 60000,
      actualAchievement: 45000,
      dealsClosedCount: 2,
      activeTasksCount: 3,
      reportingManager: parentMember.name
    });
    setIsMemberModalOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name) return;

    if (memberModalMode === 'add') {
      const newMember: DeptMemberNode = {
        id: `mem-${Date.now()}`,
        employeeId: memberForm.employeeId || `EMP-${Math.floor(7000 + Math.random() * 1000)}`,
        name: memberForm.name,
        designation: memberForm.designation || 'Account Executive',
        email: memberForm.email || `${memberForm.name.toLowerCase().replace(/\s+/g, '.')}@acme.com`,
        phone: memberForm.phone || '+1 (555) 014-8800',
        attendanceToday: memberForm.attendanceToday || 'Present',
        status: memberForm.status || 'Active',
        workloadScore: Number(memberForm.workloadScore) || 75,
        monthlyTarget: Number(memberForm.monthlyTarget) || 100000,
        actualAchievement: Number(memberForm.actualAchievement) || 0,
        dealsClosedCount: Number(memberForm.dealsClosedCount) || 0,
        activeTasksCount: Number(memberForm.activeTasksCount) || 1,
        reportingManager: teams.find(t => t.id === targetTeamForMember)?.leader?.name || 'Department Head',
        directReports: []
      };

      const updatedTeams = teams.map(t => {
        if (t.id === targetTeamForMember || t.name === targetTeamForMember) {
          return { ...t, members: [...(t.members || []), newMember] };
        }
        return t;
      });
      await persistHierarchy({ ...hierarchy, teams: updatedTeams }, `Added ${newMember.name} to reporting line.`);
    } else if (memberModalMode === 'edit') {
      const updatedTeams = teams.map(t => {
        return {
          ...t,
          members: (t.members || []).map(m => {
            if (m.id === memberForm.id) {
              return { ...m, ...memberForm } as DeptMemberNode;
            }
            if (m.directReports && m.directReports.length > 0) {
              return {
                ...m,
                directReports: m.directReports.map(sub => sub.id === memberForm.id ? { ...sub, ...memberForm } as DeptMemberNode : sub)
              };
            }
            return m;
          })
        };
      });
      await persistHierarchy({ ...hierarchy, teams: updatedTeams }, `Updated profile for ${memberForm.name}.`);
    } else if (memberModalMode === 'add_sub_report') {
      const subReport: DeptMemberNode = {
        id: `sub-mem-${Date.now()}`,
        employeeId: memberForm.employeeId || `EMP-${Math.floor(9000 + Math.random() * 999)}`,
        name: memberForm.name,
        designation: memberForm.designation || 'Associate SDR',
        email: memberForm.email || `${memberForm.name.toLowerCase().replace(/\s+/g, '.')}@acme.com`,
        phone: memberForm.phone || '+1 (555) 014-9900',
        attendanceToday: memberForm.attendanceToday || 'Present',
        status: memberForm.status || 'Active',
        workloadScore: Number(memberForm.workloadScore) || 65,
        monthlyTarget: Number(memberForm.monthlyTarget) || 60000,
        actualAchievement: Number(memberForm.actualAchievement) || 0,
        dealsClosedCount: Number(memberForm.dealsClosedCount) || 0,
        activeTasksCount: Number(memberForm.activeTasksCount) || 1,
        reportingManager: memberForm.reportingManager || 'Senior Executive'
      };

      const updatedTeams = teams.map(t => {
        return {
          ...t,
          members: (t.members || []).map(m => {
            if (m.id === parentMemberIdForSubReport) {
              return {
                ...m,
                directReports: [...(m.directReports || []), subReport]
              };
            }
            return m;
          })
        };
      });
      await persistHierarchy({ ...hierarchy, teams: updatedTeams }, `Added direct report ${subReport.name}.`);
    }

    setIsMemberModalOpen(false);
  };

  const handleDeleteMember = async (member: DeptMemberNode) => {
    const confirmed = await confirm({
      title: 'Confirm Member Removal',
      description: `Are you sure you want to proceed with removing ${member.name} (${member.designation}) from the department reporting tree?`,
      confirmLabel: 'Proceed & Remove',
      cancelLabel: 'Cancel',
      variant: 'danger',
      consequence: 'Work items, active deals, and open customer follow-ups assigned to this individual will need reallocation.'
    });

    if (!confirmed) return;

    const updatedTeams = teams.map(t => ({
      ...t,
      members: (t.members || []).filter(m => {
        if (m.id === member.id) return false;
        if (m.directReports) {
          m.directReports = m.directReports.filter(sub => sub.id !== member.id);
        }
        return true;
      })
    }));

    await persistHierarchy({ ...hierarchy, teams: updatedTeams }, `Removed ${member.name} from reporting structure.`);
  };

  const handleResetHierarchy = async () => {
    const confirmed = await confirm({
      title: 'Reset Reporting Hierarchy Baseline',
      description: 'Are you sure you want to proceed with resetting the department hierarchy back to enterprise default settings?',
      confirmLabel: 'Proceed & Reset',
      cancelLabel: 'Cancel',
      variant: 'warning'
    });

    if (!confirmed) return;

    localStorage.removeItem(`arsp_dept_hierarchy_${deptName}`);
    await loadHierarchy();
    showToast('Department hierarchy reset to corporate baseline.');
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner matching user screenshot */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Organizational Structure</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-cyan-400" />
            Team Hierarchy &amp; Reporting Lines
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Visual department chart detailing executive ownership, divisional leadership, and individual team membership.
          </p>
        </div>

        {/* Action Buttons matching screenshot */}
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenReassignModal()}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<Edit3 className="w-3.5 h-3.5" />}
          >
            Edit Hierarchy
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenAddTeam}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<FolderPlus className="w-3.5 h-3.5 text-cyan-300" />}
          >
            + Add Unit
          </Button>

          <ExportButtons
            onDark
            onExportCsv={handleExportCsv}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadHierarchy}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Chart
          </Button>
        </div>
      </div>

      {/* KPI & Department Overview Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Total Headcount</span>
            <Users className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-slate-900 dark:text-white">{totalHeadcount}</span>
            <span className="text-[11px] text-slate-400">Members across {teams.length} units</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold uppercase tracking-wider text-[10px]">On-Duty Presence</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">{presentCount}</span>
            <span className="text-[11px] text-slate-400">Present &bull; {onLeaveCount} On Leave</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Department Quota</span>
            <TrendingUp className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-slate-900 dark:text-white">{head?.annualQuota || '$4.5M'}</span>
            <span className="text-[11px] text-emerald-500 font-bold">{head?.achievementRate || '94.2%'} Attainment</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Divisional Units</span>
            <Layers className="w-4 h-4 text-purple-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-slate-900 dark:text-white">{teams.length}</span>
            <span className="text-[11px] text-slate-400">Active functional teams</span>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628]">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search hierarchy by name, role, email..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Present">Present (Active)</option>
            <option value="On Leave">On Leave</option>
            <option value="Remote">Remote</option>
            <option value="In Field">In Field</option>
          </select>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetHierarchy}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            icon={<RotateCcw className="w-3 h-3" />}
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Visual Hierarchy Diagram */}
      <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs flex flex-col items-center space-y-8 overflow-x-auto min-w-[700px]">
        {/* Tier 1: Department Head Card matching screenshot with added details */}
        {head && (
          <div className="flex flex-col items-center">
            <div className="w-96 p-5 rounded-2xl bg-gradient-to-br from-[#0E284F] to-[#0B1F3A] text-white border border-blue-500/40 shadow-xl text-center space-y-3 relative group transition-all duration-200 hover:border-cyan-400">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-cyan-500 text-slate-900 text-[10px] font-extrabold tracking-wider uppercase shadow-xs">
                Department Head
              </span>

              {/* Avatar & Name */}
              <div className="pt-2 flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-cyan-600/30 border-2 border-cyan-400 flex items-center justify-center text-base font-bold text-cyan-200 shadow-inner mb-1.5">
                  {(head.name || 'MS').split(' ').map(n => n[0]).join('')}
                </div>
                <h3 className="text-base font-bold font-heading">{head.name || 'Marcus Sterling'}</h3>
                <p className="text-xs text-slate-300">{head.designation || 'Executive Department Director'}</p>
                <span className="text-[10px] font-mono text-cyan-300 mt-0.5">{head.employeeId || 'EMP-1001'} &bull; {deptName}</span>
              </div>

              {/* Rich Details */}
              <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px] text-slate-300 text-left">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{head.email || 'dept.head@acme.com'}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{head.phone || '+1 (555) 019-2834'}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{head.location || 'HQ - Executive Wing'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className="text-emerald-400 font-bold">{head.status || 'Active'}</span>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] bg-white/5 p-2 rounded-xl">
                <div>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Department Quota</span>
                  <span className="font-bold text-white">{head.annualQuota || '$4.5M Target'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Attainment</span>
                  <span className="font-bold text-emerald-400">{head.achievementRate || '94.2%'}</span>
                </div>
              </div>

              {/* Quick Card Edit Buttons */}
              <div className="flex items-center justify-center gap-2 pt-1 border-t border-white/10">
                <button
                  onClick={handleOpenEditHead}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 transition-colors flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> Edit Details
                </button>
                <button
                  onClick={handleOpenAddTeam}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 transition-colors flex items-center gap-1"
                >
                  <FolderPlus className="w-3 h-3" /> + Add Divisional Unit
                </button>
              </div>
            </div>

            {/* Tree Branch Connectors */}
            <div className="w-0.5 h-8 bg-slate-300 dark:bg-slate-700 my-1" />
            <div className="w-3/4 max-w-2xl h-0.5 bg-slate-300 dark:bg-slate-700" />
          </div>
        )}

        {/* Tier 2: Functional Teams & Leads matching screenshot */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
          {filteredTeams.map((team: any, idx: number) => (
            <div key={team.id || idx} className="flex flex-col items-center space-y-4">
              {/* Unit Card */}
              <div className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shadow-xs space-y-3 text-center relative group">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 rounded-md">
                    {team.code || `DIV-UNIT-0${idx + 1}`} &bull; Divisional Unit
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditTeam(team)}
                      className="p-1 text-slate-400 hover:text-brand-blue rounded-md hover:bg-white dark:hover:bg-slate-800"
                      title="Edit Divisional Unit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteTeam(team)}
                      className="p-1 text-slate-400 hover:text-rose-500 rounded-md hover:bg-white dark:hover:bg-slate-800"
                      title="Delete Unit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="text-base font-bold text-slate-900 dark:text-white">{team?.name || 'Unnamed Team'}</h4>

                {/* Team Leader Box matching screenshot */}
                {team?.leader && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs text-left space-y-1 relative">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Team Leader:</span>
                      <span className="text-[10px] font-bold text-amber-500 flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-current" /> {team.leader.rating || '4.9'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-0.5">
                      <div className="w-8 h-8 rounded-full bg-brand-blue/10 dark:bg-blue-900/40 text-brand-blue dark:text-cyan-400 font-bold flex items-center justify-center text-xs shrink-0">
                        {team.leader.name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-xs">{team?.leader?.name || 'Unknown'}</p>
                        <span className="text-[11px] text-slate-500 block">{team?.leader?.designation || 'Lead'}</span>
                      </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-slate-400">
                      <span>{team.leader.email || 'dept.head@acme.com'}</span>
                      <span className="text-emerald-500 font-bold">{team.leader.status || 'Active'}</span>
                    </div>
                  </div>
                )}

                {/* Unit Targets & Metrics */}
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800/40 p-2 rounded-xl text-left">
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400">Pipeline Allocation</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{team.pipeline || '$1.45M'}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400">Target Attainment</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{team.target || '$2.2M'}</span>
                  </div>
                </div>

                {/* Add Member Button directly on the Unit */}
                <div className="pt-1">
                  <button
                    onClick={() => handleOpenAddMember(team.id)}
                    className="w-full py-1.5 rounded-xl border border-dashed border-brand-blue/40 text-brand-blue dark:text-cyan-400 text-xs font-semibold hover:bg-brand-blue/5 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> + Add Member to Unit
                  </button>
                </div>
              </div>

              {/* Connector line down to members */}
              <div className="w-0.5 h-6 bg-slate-200 dark:bg-slate-800" />

              {/* Tier 3: Team Members matching screenshot */}
              <div className="w-full space-y-2.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center block">
                  Assigned Team Members ({(team?.filteredMembers || team?.members || []).length})
                </span>

                {(team?.filteredMembers || team?.members || []).map((member: DeptMemberNode) => (
                  <div
                    key={member.id}
                    className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B1628] shadow-2xs text-xs hover:border-brand-blue/50 transition-all space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {/* Attendance Dot on Avatar */}
                        <div className="relative">
                          <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-[11px]">
                            {member.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#0B1628] ${
                              member.attendanceToday === 'Present'
                                ? 'bg-emerald-500'
                                : member.attendanceToday === 'On Leave'
                                ? 'bg-amber-500'
                                : 'bg-sky-500'
                            }`}
                          />
                        </div>

                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{member?.name || 'Unknown'}</p>
                          <span className="text-[11px] text-slate-400">{member?.designation || 'Member'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            member?.attendanceToday === 'Present'
                              ? 'success'
                              : member?.attendanceToday === 'On Leave'
                              ? 'warning'
                              : 'info'
                          }
                          size="sm"
                        >
                          {member?.attendanceToday || 'Present'}
                        </Badge>
                      </div>
                    </div>

                    {/* Rich Details */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-1 text-[11px] text-slate-400">
                      <div className="truncate">
                        <span className="font-mono text-[10px] text-slate-500">{member.employeeId || 'EMP-7041'}</span>
                      </div>
                      <div className="text-right truncate font-mono text-[10px]">
                        {member.email}
                      </div>
                    </div>

                    {/* Capacity / Workload Indicator */}
                    <div className="pt-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                        <span>Workload Capacity:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{member.workloadScore || 75}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            (member.workloadScore || 75) > 80
                              ? 'bg-amber-500'
                              : 'bg-brand-blue'
                          }`}
                          style={{ width: `${member.workloadScore || 75}%` }}
                        />
                      </div>
                    </div>

                    {/* Member Action Toolbar */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditMember(member, team.id)}
                          className="px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px] flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3 text-brand-blue" /> Edit
                        </button>
                        <button
                          onClick={() => handleOpenReassignModal(member.id)}
                          className="px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px] flex items-center gap-1"
                        >
                          <ArrowRightLeft className="w-3 h-3 text-cyan-500" /> Reassign
                        </button>
                        <button
                          onClick={() => handleOpenAddSubReport(member, team.id)}
                          className="px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px] flex items-center gap-1"
                          title="Add direct report subordinate under this member"
                        >
                          <Plus className="w-3 h-3 text-emerald-500" /> Add Report
                        </button>
                      </div>

                      <button
                        onClick={() => handleDeleteMember(member)}
                        className="p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500"
                        title="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Tier 4: Nested Subordinate Direct Reports */}
                    {member.directReports && member.directReports.length > 0 && (
                      <div className="mt-2 pl-3 border-l-2 border-brand-blue/30 space-y-2 pt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Direct Reports ({member.directReports.length})
                        </span>
                        {member.directReports.map((sub: DeptMemberNode) => (
                          <div
                            key={sub.id}
                            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between"
                          >
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{sub.name}</p>
                              <span className="text-[10px] text-slate-400">{sub.designation}</span>
                            </div>
                            <Badge variant={sub.attendanceToday === 'Present' ? 'success' : 'warning'} size="sm">
                              {sub.attendanceToday}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: REASSIGN REPORTING HIERARCHY (USER SCREENSHOT) */}
      {/* ======================================================== */}
      {isReassignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-brand-blue" />
                Reassign Reporting Hierarchy
              </h3>
              <button
                onClick={() => setIsReassignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReassignment} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Team Member to Reassign *
                </label>
                <select
                  value={reassignMemberId}
                  onChange={e => {
                    setReassignMemberId(e.target.value);
                    const m = allMembers.find(mem => mem.id === e.target.value);
                    if (m) setReassignTargetTeam(m.teamName);
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue"
                >
                  {allMembers.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.teamName || 'Unassigned'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Target Team / Reporting Group *
                </label>
                <select
                  value={reassignTargetTeam}
                  onChange={e => setReassignTargetTeam(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue"
                >
                  {teams.map(t => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Reassigning a member triggers a two-step confirmation to verify reporting line changes and quota handoffs.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setIsReassignModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSaving || !reassignMemberId}
                >
                  {isSaving ? 'Reassigning...' : 'Save Reassignment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: EDIT DEPARTMENT HEAD DETAILS */}
      {/* ======================================================== */}
      {isHeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-cyan-400" />
                Edit Department Head Profile
              </h3>
              <button
                onClick={() => setIsHeadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHead} className="space-y-3 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={headForm.name || ''}
                    onChange={e => setHeadForm({ ...headForm, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    value={headForm.designation || ''}
                    onChange={e => setHeadForm({ ...headForm, designation: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={headForm.email || ''}
                    onChange={e => setHeadForm({ ...headForm, email: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Direct Phone</label>
                  <input
                    type="text"
                    value={headForm.phone || ''}
                    onChange={e => setHeadForm({ ...headForm, phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Office Location</label>
                  <input
                    type="text"
                    value={headForm.location || ''}
                    onChange={e => setHeadForm({ ...headForm, location: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Annual Department Quota</label>
                  <input
                    type="text"
                    value={headForm.annualQuota || ''}
                    onChange={e => setHeadForm({ ...headForm, annualQuota: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsHeadModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: ADD / EDIT DIVISIONAL UNIT */}
      {/* ======================================================== */}
      {isTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-brand-blue" />
                {teamModalMode === 'add' ? 'Create New Divisional Unit' : 'Edit Divisional Unit'}
              </h3>
              <button
                onClick={() => setIsTeamModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} className="space-y-3 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Unit Name *</label>
                  <input
                    type="text"
                    required
                    value={teamForm.name || ''}
                    onChange={e => setTeamForm({ ...teamForm, name: e.target.value })}
                    placeholder="e.g. Strategic Enterprise Accounts"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Unit Code</label>
                  <input
                    type="text"
                    value={teamForm.code || ''}
                    onChange={e => setTeamForm({ ...teamForm, code: e.target.value })}
                    placeholder="e.g. DIV-COMM-03"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Team Leader Name *</label>
                  <input
                    type="text"
                    required
                    value={teamForm.leader?.name || ''}
                    onChange={e => setTeamForm({
                      ...teamForm,
                      leader: { ...(teamForm.leader as DeptTeamLeaderNode), name: e.target.value }
                    })}
                    placeholder="e.g. Marcus Sterling"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Leader Designation</label>
                  <input
                    type="text"
                    value={teamForm.leader?.designation || ''}
                    onChange={e => setTeamForm({
                      ...teamForm,
                      leader: { ...(teamForm.leader as DeptTeamLeaderNode), designation: e.target.value }
                    })}
                    placeholder="e.g. Regional Commercial Lead"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Target Attainment ($)</label>
                  <input
                    type="text"
                    value={teamForm.target || ''}
                    onChange={e => setTeamForm({ ...teamForm, target: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Pipeline Allocation ($)</label>
                  <input
                    type="text"
                    value={teamForm.pipeline || ''}
                    onChange={e => setTeamForm({ ...teamForm, pipeline: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsTeamModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving ? 'Saving...' : teamModalMode === 'add' ? 'Create Unit' : 'Save Unit Details'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: ADD / EDIT TEAM MEMBER & SUB-REPORT */}
      {/* ======================================================== */}
      {isMemberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-brand-blue" />
                {memberModalMode === 'add'
                  ? 'Add Team Member to Hierarchy'
                  : memberModalMode === 'add_sub_report'
                  ? 'Add Direct Subordinate Report'
                  : 'Edit Team Member Profile'}
              </h3>
              <button
                onClick={() => setIsMemberModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-3 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={memberForm.name || ''}
                    onChange={e => setMemberForm({ ...memberForm, name: e.target.value })}
                    placeholder="e.g. Alex Vance"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Designation / Role *</label>
                  <input
                    type="text"
                    required
                    value={memberForm.designation || ''}
                    onChange={e => setMemberForm({ ...memberForm, designation: e.target.value })}
                    placeholder="e.g. Account Executive"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={memberForm.employeeId || ''}
                    onChange={e => setMemberForm({ ...memberForm, employeeId: e.target.value })}
                    placeholder="e.g. EMP-7041"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Attendance Status *</label>
                  <select
                    value={memberForm.attendanceToday || 'Present'}
                    onChange={e => setMemberForm({ ...memberForm, attendanceToday: e.target.value as any })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Present">Present (Active)</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Remote">Remote</option>
                    <option value="In Field">In Field</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Corporate Email *</label>
                  <input
                    type="email"
                    required
                    value={memberForm.email || ''}
                    onChange={e => setMemberForm({ ...memberForm, email: e.target.value })}
                    placeholder="e.g. alex.v@acme.com"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Direct Phone</label>
                  <input
                    type="text"
                    value={memberForm.phone || ''}
                    onChange={e => setMemberForm({ ...memberForm, phone: e.target.value })}
                    placeholder="e.g. +1 (555) 014-8831"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Workload Capacity (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={memberForm.workloadScore ?? 75}
                    onChange={e => setMemberForm({ ...memberForm, workloadScore: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Monthly Quota ($)</label>
                  <input
                    type="number"
                    value={memberForm.monthlyTarget ?? 100000}
                    onChange={e => setMemberForm({ ...memberForm, monthlyTarget: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsMemberModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving ? 'Saving...' : memberModalMode === 'edit' ? 'Save Member Profile' : 'Add to Tree'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Two-step verification confirmation dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
export default DeptHierarchyPage;
