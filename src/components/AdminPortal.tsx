/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Eye, 
  Plus, 
  LogOut, 
  Lock, 
  User as UserIcon,
  Calendar,
  Database,
  Plane,
  Link as LinkIcon,
  Check,
  Settings as SettingsIcon,
  X,
  Sparkles,
  Loader2,
  Edit as EditIcon,
  Smartphone,
  Wifi,
  ShoppingBag,
  QrCode,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  MessageSquare,
  AlertCircle,
  Copy,
  ExternalLink,
  ShieldCheck,
  Download,
  FileSpreadsheet,
  Printer,
  TrendingUp,
  BarChart3,
  CheckSquare,
  Square,
  Filter,
  Layers,
  DollarSign,
  Globe,
  Users,
  UserCheck,
  UserPlus,
  PhoneCall,
  MessageCircle,
  Ticket,
  CreditCard,
  Info,
  Disc3,
  Wallet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, AppSettings, Panel, ESimOrder, CustomerUser } from '../types';
import { packageService } from '../lib/packageService';
import { orderService } from '../lib/orderService';
import { customerAuthService, normalizePhoneNumber, formatPhoneForDisplay } from '../lib/customerAuthService';
import AdminVouchersTab from './AdminVouchersTab';
import AdminEmployeesTab from './AdminEmployeesTab';
import AdminSpinWheelTab from './AdminSpinWheelTab';
import AdminQistTab from './AdminQistTab';

interface AdminPortalProps {
  onLogout: () => void;
  pdfList: PDFMetadata[];
  onUpload: () => void;
  onDelete: (id: string) => void;
  onView: (pdf: PDFMetadata) => void;
  settings: AppSettings | null;
  onUpdateSettings: (settings: AppSettings) => void;
}

export default function AdminPortal({ onLogout, pdfList, onUpload, onDelete, onView, settings, onUpdateSettings }: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<'packages' | 'orders' | 'users' | 'vouchers' | 'fib_settings' | 'panels' | 'employees' | 'spin_wheel' | 'qist'>('packages');
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [pdfExternalUrl, setPdfExternalUrl] = useState('');
  const [isEidPackage, setIsEidPackage] = useState(false);
  const [selectedPanelTag, setSelectedPanelTag] = useState<string>('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [copyingId, setCopyingId] = useState<string | null>(null);

  // Edit Package States
  const [editingPdf, setEditingPdf] = useState<PDFMetadata | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editExternalUrl, setEditExternalUrl] = useState('');
  const [editIsEidPackage, setEditIsEidPackage] = useState(false);
  const [editSelectedPanelTag, setEditSelectedPanelTag] = useState<string>('');
  const [showEditModal, setShowEditModal] = useState(false);

  // Orders State
  const [orders, setOrders] = useState<ESimOrder[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending' | 'approved' | 'declined'>('all');
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [decliningOrder, setDecliningOrder] = useState<ESimOrder | null>(null);
  const [declineReasonInput, setDeclineReasonInput] = useState('');
  const [isProcessingOrder, setIsProcessingOrder] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // Customer Users Management State
  const [users, setUsers] = useState<CustomerUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'with_orders' | 'no_orders'>('all');
  const [selectedUserForOrders, setSelectedUserForOrders] = useState<CustomerUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<CustomerUser | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  // Edit Customer User State
  const [editingUser, setEditingUser] = useState<CustomerUser | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserNotes, setEditUserNotes] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Add Customer User State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('123456');
  const [newUserNotes, setNewUserNotes] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // Batch deletion & Order confirmation modal
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [deleteOrderModalTarget, setDeleteOrderModalTarget] = useState<{
    type: 'single' | 'batch' | 'declined';
    order?: ESimOrder;
    count?: number;
  } | null>(null);
  const [isDeletingOrders, setIsDeletingOrders] = useState(false);
  const [showSalesReportModal, setShowSalesReportModal] = useState(false);

  const qrFileInputRef = useRef<HTMLInputElement>(null);

  // Local settings state
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings || {
    showAnnouncement: false,
    announcementText: 'پاکێجی تایبەتی جەژن ئێستا بەردەستە!',
    announcementTitle: 'ئۆفەری تایبەتی جەژن',
    announcementColor: '#e11d48',
    announcementIconUrl: '',
    panels: [],
    esimSettings: {
      whatsappNumber: '7703330200',
      usdToIqdRate: 1450,
      eurToUsdRate: 1.09,
      additionalUsdFee: 3
    },
    fibSettings: {
      recipientName: 'Coach Travel / کۆچ تراڤڵ',
      accountNumber: '',
      qrCodeUrl: '',
      instructions: ''
    }
  });

  useEffect(() => {
    if (settings) {
      setLocalSettings({
        ...settings,
        panels: settings.panels || [],
        esimSettings: settings.esimSettings || {
          whatsappNumber: '7703330200',
          usdToIqdRate: 1450,
          eurToUsdRate: 1.09,
          additionalUsdFee: 3
        },
        fibSettings: settings.fibSettings || {
          recipientName: 'Coach Travel / کۆچ تراڤڵ',
          accountNumber: '',
          qrCodeUrl: '',
          instructions: ''
        }
      });
    }
  }, [settings]);

  // Subscribe to real-time eSIM orders
  useEffect(() => {
    const unsubscribe = orderService.subscribeToAllOrders((allOrders) => {
      setOrders(allOrders);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Subscribe to real-time registered customer users
  useEffect(() => {
    const unsubscribe = customerAuthService.subscribeToAllUsers((allUsers) => {
      setUsers(allUsers);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;

  const handleEditClick = (pdf: PDFMetadata) => {
    setEditingPdf(pdf);
    setEditTitle(pdf.title);
    setEditExternalUrl(pdf.url);
    setEditIsEidPackage(!!pdf.isEidPackage);
    setEditSelectedPanelTag(pdf.panelTag || '');
    setShowEditModal(true);
  };

  const confirmEdit = async () => {
    if (!editingPdf) return;
    if (!editTitle.trim()) {
      alert('تکایە ناونیشانی پاکێجەکە بنووسە.');
      return;
    }
    
    if (!editExternalUrl.trim()) {
      alert('تکایە لینکی پاکێجەکە بنووسە.');
      return;
    }

    setIsUploading(true);

    try {
      const updatedPdf: PDFMetadata = {
        ...editingPdf,
        title: editTitle.trim(),
        url: editExternalUrl.trim(),
        isEidPackage: editIsEidPackage,
        panelTag: editSelectedPanelTag || undefined
      };

      if (!updatedPdf.panelTag) {
        delete updatedPdf.panelTag;
      }

      await packageService.addPackage(updatedPdf);

      setIsUploading(false);
      setShowEditModal(false);
      setEditingPdf(null);
      onUpload();
    } catch (err: any) {
      console.error('Edit process error:', err);
      alert(err.message || 'کرداری نوێکردنەوەکە سەرکەوتوو نەبوو.');
      setIsUploading(false);
    }
  };

  const handleAddPackageClick = () => {
    setUploadTitle('');
    setPdfExternalUrl('');
    setIsEidPackage(false);
    setSelectedPanelTag('');
    setShowUploadModal(true);
  };

  const handleOpenSettings = () => {
    if (settings) {
      setLocalSettings({
        ...settings,
        panels: settings.panels || []
      });
    }
    setShowSettingsModal(true);
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      await packageService.updateSettings(localSettings);
      onUpdateSettings(localSettings);
      setShowSettingsModal(false);
      alert('ڕێکخستنەکان بە سەرکەوتوویی پاشەکەوت کران.');
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('هەڵەیەک ڕوویدا لە کاتی پاشەکەوتکردنی ڕێکخستنەکان.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const addPanel = () => {
    const newPanel: Panel = {
      id: Math.random().toString(36).substring(7),
      title: 'بەشی نوێ',
      text: 'دەقی پانێڵ لێرە بنووسە',
      color: '#e11d48',
      isActive: true,
      tag: 'panel_' + Math.random().toString(36).substring(7)
    };
    setLocalSettings(prev => ({
      ...prev,
      panels: [...(prev.panels || []), newPanel]
    }));
  };

  const updatePanel = (id: string, updates: Partial<Panel>) => {
    setLocalSettings(prev => ({
      ...prev,
      panels: (prev.panels || []).map(p => p.id === id ? { ...p, ...updates } : p)
    }));
  };

  const removePanel = (id: string) => {
    setLocalSettings(prev => ({
      ...prev,
      panels: (prev.panels || []).filter(p => p.id !== id)
    }));
  };

  const handleCopyLink = (id: string) => {
    const link = `${window.location.origin}/p/${id}`;
    navigator.clipboard.writeText(link);
    setCopyingId(id);
    setTimeout(() => setCopyingId(null), 2000);
  };

  const confirmUpload = async () => {
    if (!uploadTitle.trim()) {
      alert('تکایە ناونیشانی پاکێجەکە بنووسە.');
      return;
    }
    
    if (!pdfExternalUrl.trim()) {
      alert('تکایە لینکی پاکێجەکە بنووسە.');
      return;
    }

    setIsUploading(true);

    try {
      const packageId = Math.random().toString(36).substring(7);
      
      const newPdf: PDFMetadata = {
        id: packageId,
        title: uploadTitle.trim(),
        url: pdfExternalUrl.trim(),
        uploadDate: Date.now(),
        authorId: 'admin',
        isEidPackage: isEidPackage
      };

      if (selectedPanelTag) {
        newPdf.panelTag = selectedPanelTag;
      }
      
      newPdf.size = 0;

      await packageService.addPackage(newPdf);

      setIsUploading(false);
      setShowUploadModal(false);
      setPdfExternalUrl('');
      setUploadTitle('');
      onUpload();
    } catch (err: any) {
      console.error('Upload process error:', err);
      alert(err.message || 'پاشەکەوتکردن سەرکەوتوو نەبوو.');
      setIsUploading(false);
    }
  };

  const confirmDelete = () => {
    if (showDeleteModal) {
      onDelete(showDeleteModal);
      setShowDeleteModal(null);
    }
  };

  // FIB QR Image Upload Handler
  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setLocalSettings(prev => ({
            ...prev,
            fibSettings: {
              ...prev.fibSettings,
              qrCodeUrl: compressed
            }
          }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Order Actions
  const handleApproveOrder = async (order: ESimOrder) => {
    setIsProcessingOrder(order.id);
    try {
      await orderService.updateOrderStatus(order.id, 'approved');
    } catch (err) {
      console.error('Failed to approve order:', err);
      alert('کێشەیەک ڕوویدا لە پەسەندکردنی داواکاری');
    } finally {
      setIsProcessingOrder(null);
    }
  };

  const handleOpenDeclineModal = (order: ESimOrder) => {
    setDecliningOrder(order);
    setDeclineReasonInput('پسوولەی پارەدانەکە نادروستە یان پارەکە لە FIB وەرنەگیراوە.');
  };

  const handleConfirmDecline = async () => {
    if (!decliningOrder) return;
    setIsProcessingOrder(decliningOrder.id);
    try {
      await orderService.updateOrderStatus(decliningOrder.id, 'declined', {
        declineReason: declineReasonInput.trim() || 'پسوولەی پارەدانەکە نادروستە.'
      });
      setDecliningOrder(null);
    } catch (err) {
      console.error('Failed to decline order:', err);
      alert('کێشەیەک ڕوویدا لە ڕەتکردنەوەی داواکاری');
    } finally {
      setIsProcessingOrder(null);
    }
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    setTimeout(() => setCopiedRef(null), 2000);
  };

  // Order Analytics & Calculations
  const approvedOrders = orders.filter(o => o.status === 'approved');
  const pendingOrders = orders.filter(o => o.status === 'pending');
  const declinedOrders = orders.filter(o => o.status === 'declined');

  const totalSoldIqd = approvedOrders.reduce((sum, o) => sum + (Number(o.priceIqd) || 0), 0);
  const totalSoldUsd = approvedOrders.reduce((sum, o) => sum + (Number(o.priceUsd) || 0), 0);

  const pendingRevenueIqd = pendingOrders.reduce((sum, o) => sum + (Number(o.priceIqd) || 0), 0);
  const pendingRevenueUsd = pendingOrders.reduce((sum, o) => sum + (Number(o.priceUsd) || 0), 0);

  // Country sales breakdown
  const countrySalesSummary: { [country: string]: { count: number; totalIqd: number; totalUsd: number } } = {};
  approvedOrders.forEach(o => {
    const c = o.planCountry || 'دیارینەکراو';
    if (!countrySalesSummary[c]) {
      countrySalesSummary[c] = { count: 0, totalIqd: 0, totalUsd: 0 };
    }
    countrySalesSummary[c].count += 1;
    countrySalesSummary[c].totalIqd += Number(o.priceIqd) || 0;
    countrySalesSummary[c].totalUsd += Number(o.priceUsd) || 0;
  });

  // Filtered Orders
  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    const searchLower = orderSearch.toLowerCase();
    const matchesSearch = 
      !orderSearch ||
      o.referenceCode.toLowerCase().includes(searchLower) ||
      o.userName.toLowerCase().includes(searchLower) ||
      o.userPhone.includes(searchLower) ||
      o.planName.toLowerCase().includes(searchLower) ||
      o.planCountry.toLowerCase().includes(searchLower);

    return matchesStatus && matchesSearch;
  });

  // Batch Selection Handlers
  const handleToggleSelectOrder = (orderId: string) => {
    setSelectedOrderIds(prev => 
      prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]
    );
  };

  const handleSelectAllFiltered = () => {
    // Only select non-approved orders for deletion safety, or select all filtered
    const nonApprovedFiltered = filteredOrders.filter(o => o.status !== 'approved').map(o => o.id);
    const allNonApprovedSelected = nonApprovedFiltered.length > 0 && nonApprovedFiltered.every(id => selectedOrderIds.includes(id));
    if (allNonApprovedSelected) {
      // Unselect filtered non-approved
      setSelectedOrderIds(prev => prev.filter(id => !nonApprovedFiltered.includes(id)));
    } else {
      // Add all filtered non-approved
      setSelectedOrderIds(prev => Array.from(new Set([...prev, ...nonApprovedFiltered])));
    }
  };

  const handleDeselectAll = () => {
    setSelectedOrderIds([]);
  };

  // Delete Action Confirmations
  const handlePromptDeleteSingle = (order: ESimOrder) => {
    if (order.status === 'approved') {
      alert('داواکاری پەسەندکراو ناتوانرێت بسڕدرێتەوە بەهۆی پاراستنی مێژووی فرۆش و ژمێریاری.');
      return;
    }
    setDeleteOrderModalTarget({ type: 'single', order });
  };

  const handlePromptDeleteBatch = () => {
    if (selectedOrderIds.length === 0) return;
    const approvedIds = new Set(orders.filter(o => o.status === 'approved').map(o => o.id));
    const safeToDelete = selectedOrderIds.filter(id => !approvedIds.has(id));
    if (safeToDelete.length === 0) {
      alert('داواکارییە پەسەندکراوەکان پارێزراون لە سڕینەوە.');
      return;
    }
    setDeleteOrderModalTarget({ type: 'batch', count: safeToDelete.length });
  };

  const handlePromptClearDeclined = () => {
    const count = orders.filter(o => o.status === 'declined').length;
    if (count === 0) {
      alert('هیچ داواکارییەکی ڕەتکراوە نییە بۆ سڕینەوە.');
      return;
    }
    setDeleteOrderModalTarget({ type: 'declined', count });
  };

  const handleConfirmDelete = async () => {
    if (!deleteOrderModalTarget) return;
    setIsDeletingOrders(true);

    const target = deleteOrderModalTarget;

    try {
      if (target.type === 'single' && target.order) {
        if (target.order.status === 'approved') {
          alert('داواکاری پەسەندکراو پارێزراوە لە سڕینەوە.');
          setDeleteOrderModalTarget(null);
          setIsDeletingOrders(false);
          return;
        }
        const orderId = target.order.id;
        // Optimistically remove from state immediately
        setOrders(prev => prev.filter(o => o.id !== orderId));
        setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
        await orderService.deleteOrder(orderId);
      } else if (target.type === 'batch') {
        const approvedIds = new Set(orders.filter(o => o.status === 'approved').map(o => o.id));
        const safeIdsToDelete = selectedOrderIds.filter(id => !approvedIds.has(id));
        if (safeIdsToDelete.length === 0) {
          alert('داواکارییە پەسەندکراوەکان پارێزراون لە سڕینەوە.');
          setDeleteOrderModalTarget(null);
          setIsDeletingOrders(false);
          return;
        }
        const idsToDelete = new Set(safeIdsToDelete);
        setOrders(prev => prev.filter(o => !idsToDelete.has(o.id)));
        setSelectedOrderIds([]);
        await orderService.deleteMultipleOrders(safeIdsToDelete);
      } else if (target.type === 'declined') {
        const declinedIds = new Set(orders.filter(o => o.status === 'declined').map(o => o.id));
        setOrders(prev => prev.filter(o => !declinedIds.has(o.id)));
        setSelectedOrderIds(prev => prev.filter(id => !declinedIds.has(id)));
        await orderService.clearDeclinedOrders(orders);
      }
      setDeleteOrderModalTarget(null);
    } catch (err) {
      console.error('Delete failed:', err);
      alert('کێشەیەک ڕوویدا لە سڕینەوەی داواکاری');
    } finally {
      setIsDeletingOrders(false);
    }
  };

  // Enriched Customer Users with Order & Financial Analytics
  const enrichedUsers = users.map(user => {
    const userCleanPhone = normalizePhoneNumber(user.phoneNumber);
    const userOrders = orders.filter(o => {
      if (o.userId && o.userId === user.id) return true;
      if (o.userPhone && normalizePhoneNumber(o.userPhone) === userCleanPhone) return true;
      return false;
    });

    const approvedUserOrders = userOrders.filter(o => o.status === 'approved');
    const pendingUserOrders = userOrders.filter(o => o.status === 'pending');
    const declinedUserOrders = userOrders.filter(o => o.status === 'declined');

    const totalSpentIqd = approvedUserOrders.reduce((sum, o) => sum + (Number(o.priceIqd) || 0), 0);
    const totalSpentUsd = approvedUserOrders.reduce((sum, o) => sum + (Number(o.priceUsd) || 0), 0);

    return {
      ...user,
      ordersCount: userOrders.length,
      approvedCount: approvedUserOrders.length,
      pendingCount: pendingUserOrders.length,
      declinedCount: declinedUserOrders.length,
      totalSpentIqd,
      totalSpentUsd,
      orders: userOrders
    };
  });

  const filteredUsers = enrichedUsers.filter(user => {
    const term = userSearch.toLowerCase().trim();
    const matchesSearch = !term || 
      user.fullName.toLowerCase().includes(term) ||
      user.phoneNumber.includes(term) ||
      (user.notes && user.notes.toLowerCase().includes(term));

    if (!matchesSearch) return false;

    if (userFilter === 'with_orders') return user.ordersCount > 0;
    if (userFilter === 'no_orders') return user.ordersCount === 0;

    return true;
  });

  const totalUsersCount = users.length;
  const usersWithOrdersCount = enrichedUsers.filter(u => u.ordersCount > 0).length;
  const totalUserSpendIqd = enrichedUsers.reduce((sum, u) => sum + u.totalSpentIqd, 0);
  const totalUserSpendUsd = enrichedUsers.reduce((sum, u) => sum + u.totalSpentUsd, 0);

  // User Action Handlers
  const handleOpenEditUser = (user: CustomerUser) => {
    setEditingUser(user);
    setEditUserName(user.fullName);
    setEditUserPhone(user.phoneNumber);
    setEditUserPassword(user.password || '');
    setEditUserNotes(user.notes || '');
  };

  const handleSaveEditUser = async () => {
    if (!editingUser) return;
    if (!editUserName.trim()) {
      alert('تکایە ناوی بەکارهێنەر بنووسە.');
      return;
    }
    setIsSavingUser(true);
    try {
      const res = await customerAuthService.updateCustomerUser(editingUser.id, {
        fullName: editUserName.trim(),
        phoneNumber: normalizePhoneNumber(editUserPhone),
        password: editUserPassword,
        notes: editUserNotes
      });
      if (res.success) {
        setEditingUser(null);
      } else {
        alert(res.error || 'نەتوانرا زانیارییەکان نوێ بکرێنەوە');
      }
    } catch (err) {
      console.error('Failed to update user:', err);
      alert('کێشەیەک ڕوویدا لە کاتی نوێکردنەوە');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleCreateNewUser = async () => {
    if (!newUserName.trim()) {
      alert('تکایە ناوی بەکارهێنەر بنووسە.');
      return;
    }
    if (!newUserPhone.trim() || normalizePhoneNumber(newUserPhone).length < 10) {
      alert('تکایە ژمارە مۆبایلێکی دروست بنووسە (بۆ نموونە: 07701234567).');
      return;
    }
    setIsCreatingUser(true);
    try {
      const res = await customerAuthService.createCustomerByAdmin({
        fullName: newUserName.trim(),
        phoneNumber: newUserPhone.trim(),
        password: newUserPassword || '123456',
        notes: newUserNotes
      });
      if (res.success) {
        setShowAddUserModal(false);
        setNewUserName('');
        setNewUserPhone('');
        setNewUserPassword('123456');
        setNewUserNotes('');
      } else {
        alert(res.error || 'نەتوانرا بەکارهێنەر زیادبکرێت.');
      }
    } catch (err) {
      console.error('Failed to create user:', err);
      alert('کێشەیەک ڕوویدا لە دروستکردنی بەکارهێنەر');
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingUser(true);
    try {
      const res = await customerAuthService.deleteCustomerUser(userToDelete.id, userToDelete.phoneNumber);
      if (res.success) {
        // Optimistically remove from state
        setUsers(prev => prev.filter(u => u.id !== userToDelete.id));
        setUserToDelete(null);
        if (editingUser?.id === userToDelete.id) {
          setEditingUser(null);
        }
      } else {
        alert(res.error || 'نەتوانرا بەکارهێنەر بسڕدرێتەوە.');
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
      alert('کێشەیەک ڕوویدا لە سڕینەوەی بەکارهێنەر.');
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleExportUsersCSV = () => {
    if (enrichedUsers.length === 0) {
      alert('هیچ بەکارهێنەرێک نییە بۆ داگرتن.');
      return;
    }

    const headers = [
      'ناوی کڕیار (Full Name)',
      'ژمارەی مۆبایل (Phone Number)',
      'وشەی نهێنی (Password)',
      'بەرواری تۆماربوون (Joined Date)',
      'کۆی داواکارییەکان (Total Orders)',
      'داواکاری پەسەندکراو (Approved)',
      'داواکاری چاوەڕوانکراو (Pending)',
      'داواکاری ڕەتکراو (Declined)',
      'کۆی کڕین بە دینار (Total Spent IQD)',
      'کۆی کڕین بە دۆلار (Total Spent USD)',
      'تێبینی کارگێڕی (Admin Notes)'
    ];

    const rows = enrichedUsers.map(u => {
      const dateStr = new Date(u.createdAt).toLocaleString('en-GB');
      return [
        `"${(u.fullName || '').replace(/"/g, '""')}"`,
        `"${(u.phoneNumber || '').replace(/"/g, '""')}"`,
        `"${(u.password || '').replace(/"/g, '""')}"`,
        `"${dateStr}"`,
        `"${u.ordersCount}"`,
        `"${u.approvedCount}"`,
        `"${u.pendingCount}"`,
        `"${u.declinedCount}"`,
        `"${u.totalSpentIqd}"`,
        `"${u.totalSpentUsd}"`,
        `"${(u.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(h => `"${h}"`).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `CoachTravel_Customers_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // CSV Export Engine with UTF-8 BOM for Excel Kurdish/Arabic support
  const handleExportCSV = (ordersToExport: ESimOrder[], label = 'CoachTravel_eSIM_Orders') => {
    if (ordersToExport.length === 0) {
      alert('هیچ داواکارییەک نییە بۆ داگرتن.');
      return;
    }

    const headers = [
      'کۆدی ڕێفرێنس (Reference Code)',
      'ناوی کڕیار (Customer Name)',
      'ژمارەی مۆبایل (Phone Number)',
      'وڵات (Country)',
      'ناوی پاکێج (Plan Name)',
      'قەبارەی ئینتەرنێت (Data)',
      'ماوە بە ڕۆژ (Days)',
      'نرخ بە دینار (Price IQD)',
      'نرخ بە دۆلار (Price USD)',
      'دۆخی داواکاری (Status)',
      'بەرواری داواکاری (Order Date)',
      'هۆکاری ڕەتکردنەوە (Decline Reason)'
    ];

    const rows = ordersToExport.map(o => {
      const statusText = 
        o.status === 'approved' ? 'پەسەندکراو (Approved - Sold)' : 
        o.status === 'declined' ? 'ڕەتکراوە (Declined)' : 
        'لە چاوەڕوانیدایە (Pending)';
      
      const dateStr = new Date(o.createdAt).toLocaleString('en-GB');

      return [
        `"${o.referenceCode || ''}"`,
        `"${(o.userName || '').replace(/"/g, '""')}"`,
        `"${(o.userPhone || '').replace(/"/g, '""')}"`,
        `"${(o.planCountry || '').replace(/"/g, '""')}"`,
        `"${(o.planName || '').replace(/"/g, '""')}"`,
        `"${(o.planData || '').replace(/"/g, '""')}"`,
        `"${o.planDays || ''}"`,
        `"${o.priceIqd || 0}"`,
        `"${o.priceUsd || 0}"`,
        `"${statusText}"`,
        `"${dateStr}"`,
        `"${(o.declineReason || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    // UTF-8 BOM (\uFEFF) ensures Kurdish and Arabic characters render flawlessly in Microsoft Excel & Sheets
    const csvContent = '\uFEFF' + [headers.map(h => `"${h}"`).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `${label}_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text font-sans flex flex-col overflow-hidden h-screen focus-within:selection:bg-[#D4AF37]">
      {/* Top Navigation Bar */}
      <nav className="h-16 md:h-20 border-b border-[#D4AF37]/30 flex items-center justify-between px-6 md:px-10 bg-[#122E1F] text-white shrink-0 z-20 shadow-md">
        <div className="flex items-center gap-4 md:gap-6">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="لوگۆی کۆچ تراڤڵ" 
            className="h-8 md:h-12 w-auto object-contain filter drop-shadow"
            referrerPolicy="no-referrer"
          />
          <span className="font-sans text-lg md:text-2xl tracking-tight font-extrabold text-[#F5DF97] uppercase border-r border-[#D4AF37]/30 pr-4 md:pr-6">
            پۆرتاڵی بەڕێوەبەر
          </span>
        </div>
        <div className="flex items-center gap-4 md:gap-8 text-xs md:text-base font-bold">
          <span className="hidden sm:flex text-emerald-100/80 items-center gap-3">
            دۆخی سیستەم: <span className="text-[#D4AF37] font-extrabold">چالاکە</span>
          </span>
          <div className="h-5 md:h-6 w-[1px] bg-[#D4AF37]/30 hidden sm:block"></div>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-[#1B402B] flex items-center justify-center border border-[#D4AF37]/30">
               <UserIcon size={14} className="text-[#D4AF37] sm:w-4 sm:h-4 md:w-4 md:h-4" />
            </div>
            <span className="font-extrabold text-xs md:text-sm text-[#F5DF97] uppercase tracking-normal font-sans truncate max-w-[80px] sm:max-w-none">
              بەڕێوەبەر
            </span>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden text-right" dir="rtl">
        {/* Sidebar Navigation */}
        <aside className="w-20 md:w-72 border-l border-[#D4AF37]/20 bg-[#122E1F] text-white p-4 md:p-8 flex flex-col gap-6 md:gap-8 shrink-0">
          <div>
            <p className="hidden md:block text-xs uppercase tracking-normal text-[#D4AF37] mb-6 font-sans font-bold">بەشەکانی سیستەم</p>
            <ul className="space-y-2.5">
              {/* Packages Tab */}
              <li 
                onClick={() => setActiveTab('packages')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-wide transition-all ${
                  activeTab === 'packages'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <Database size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                <span className="hidden md:block">پاکێجەکان</span>
              </li>

              {/* eSIM Orders Tab with Live Counter */}
              <li 
                onClick={() => setActiveTab('orders')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'orders'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <ShoppingBag size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">داواکارییەکانی eSIM</span>
                </div>
                {pendingOrdersCount > 0 && (
                  <span className="bg-amber-500 text-black text-[11px] font-black px-2 py-0.5 rounded-full shadow shrink-0 hidden md:inline-block animate-pulse">
                    {pendingOrdersCount} نوێ
                  </span>
                )}
              </li>

              {/* Users Management Tab */}
              <li 
                onClick={() => setActiveTab('users')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'users'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <Users size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">بەکارهێنەران</span>
                </div>
                {users.length > 0 && (
                  <span className="bg-emerald-600/90 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow shrink-0 hidden md:inline-block">
                    {users.length}
                  </span>
                )}
              </li>

              {/* Vouchers & Discounts Tab */}
              <li 
                onClick={() => setActiveTab('vouchers')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'vouchers'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <Ticket size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">کۆپۆن و داشکاندن</span>
                </div>
                <span className="bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F5DF97] text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 hidden md:inline-block">
                  %
                </span>
              </li>

              {/* Employee Verification Tab */}
              <li 
                onClick={() => setActiveTab('employees')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'employees'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <ShieldCheck size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">سەلماندنی کارمەند</span>
                </div>
                <span className="bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F5DF97] text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 hidden md:inline-block">
                  نوێ
                </span>
              </li>

              {/* Spin the Wheel Codes Tab */}
              <li 
                onClick={() => setActiveTab('spin_wheel')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'spin_wheel'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <Disc3 size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">چەرخی بەخت</span>
                </div>
                <span className="bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F5DF97] text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 hidden md:inline-block">
                  کۆد
                </span>
              </li>

              {/* Qist (Installments for Salaried Employees) Tab */}
              <li 
                onClick={() => setActiveTab('qist')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide transition-all relative ${
                  activeTab === 'qist'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center md:justify-start gap-4">
                  <Wallet size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                  <span className="hidden md:block">قیستی موچەخۆران</span>
                </div>
                <span className="bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F5DF97] text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 hidden md:inline-block">
                  نوێ
                </span>
              </li>

              {/* FIB Settings & QR Tab */}
              <li 
                onClick={() => setActiveTab('fib_settings')}
                className={`px-3 py-3 md:px-5 md:py-3.5 rounded-xl cursor-pointer flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-wide transition-all ${
                  activeTab === 'fib_settings'
                    ? 'bg-[#1B402B] border border-[#D4AF37]/40 text-[#F5DF97] shadow-sm'
                    : 'text-emerald-100/80 hover:bg-[#1B402B]/60 hover:text-white'
                }`}
              >
                <QrCode size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                <span className="hidden md:block">پارەدانی FIB و QR</span>
              </li>

              {/* Panels Tab */}
              <li 
                onClick={handleOpenSettings}
                className="px-3 py-3 md:px-5 md:py-3.5 rounded-xl hover:bg-[#1B402B] text-emerald-100/90 hover:text-white cursor-pointer flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-normal transition-all"
              >
                <Plus size={20} className="md:w-5 md:h-5 text-[#D4AF37]" />
                <span className="hidden md:block">پانێڵەکان و جەژن</span>
              </li>
            </ul>
          </div>
          
          <div className="hidden md:block">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] mb-4 font-sans font-bold">دۆخی بنکەدراوە</p>
            <div className="px-4 py-3 bg-[#1B402B]/60 rounded-xl border border-[#D4AF37]/20">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse"></div>
                <span className="text-xs text-[#F5DF97] font-bold uppercase tracking-wide">Firebase: Online</span>
              </div>
              <p className="text-[10px] mt-2 text-emerald-100/70 font-bold leading-relaxed">
                داواکارییەکانی کڕین بە ڕاستەوخۆ دەگەن.
              </p>
            </div>
          </div>

          <div className="mt-auto">
            <button 
              onClick={onLogout}
              className="w-full border border-[#D4AF37]/30 text-[#F5DF97] bg-[#1B402B] p-3 md:px-5 md:py-3.5 rounded-xl text-xs font-bold uppercase tracking-wide hover:bg-[#D4AF37] hover:text-[#0d2217] transition-all flex items-center justify-center gap-3 shadow-md cursor-pointer"
              title="دەرچوون"
            >
              <LogOut size={20} className="md:w-[18px] md:h-[18px] rotate-180" />
              <span className="hidden md:block">چوونەدەرەوە</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-10 bg-[#F4F7F5] overflow-auto relative">
          <div className="max-w-6xl mx-auto">
            
            {/* VIEW 1: ESIM ORDERS MANAGEMENT */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                
                {/* Header & Export Toolbar */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl border border-[#122E1F]/10 shadow-sm">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-sans font-black tracking-tight text-[#0F2218] uppercase flex items-center gap-3">
                      <span>داواکارییەکانی eSIM و کۆی فرۆش</span>
                      {pendingOrdersCount > 0 && (
                        <span className="text-xs bg-amber-500 text-black px-3 py-1 rounded-full font-black animate-pulse">
                          {pendingOrdersCount} لە چاوەڕوانیدایە
                        </span>
                      )}
                    </h1>
                    <p className="text-xs md:text-sm text-emerald-900/70 font-bold mt-1">
                      پشکنین، پەسەندکردن، سڕینەوە، و داگرتنی خشتەی تەواوی فرۆش و داهات
                    </p>
                  </div>

                  {/* Export & Report Action Buttons */}
                  <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
                    <button
                      type="button"
                      onClick={() => setShowSalesReportModal(true)}
                      className="flex-1 md:flex-none px-4 py-2.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] border border-[#D4AF37]/40 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                    >
                      <BarChart3 size={15} className="text-[#D4AF37]" />
                      <span>ڕاپۆرتی فرۆش و چاپ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCSV(approvedOrders, 'CoachTravel_Sold_eSIM_Orders')}
                      className="flex-1 md:flex-none px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                      title="تەنها داواکارییە پەسەندکراوە فرۆشراوەکان دەردەکات"
                    >
                      <FileSpreadsheet size={15} />
                      <span>داگرتنی فرۆشراو (Sold CSV)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCSV(filteredOrders, 'CoachTravel_All_eSIM_Orders')}
                      className="flex-1 md:flex-none px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-gray-300 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                      title="داگرتنی هەموو داواکارییەکان"
                    >
                      <Download size={15} />
                      <span>داگرتنی CSV (هەموو)</span>
                    </button>
                  </div>
                </header>

                {/* TOTAL SOLD & FINANCIAL ANALYTICS BENTO */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* Card 1: Total Sold Revenue */}
                  <div className="bg-gradient-to-br from-[#122E1F] to-[#1A3E2B] text-white p-5 rounded-3xl border-2 border-[#D4AF37]/50 shadow-md relative overflow-hidden">
                    <div className="absolute -left-6 -bottom-6 opacity-10 text-[#D4AF37]">
                      <TrendingUp size={110} />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center justify-between text-xs text-[#F5DF97] font-extrabold mb-2">
                        <span className="flex items-center gap-1.5">
                          <TrendingUp size={15} className="text-[#D4AF37]" />
                          <span>کۆی فرۆشراوی سەرکەوتوو</span>
                        </span>
                        <span className="bg-[#D4AF37] text-black text-[11px] font-black px-2 py-0.5 rounded-full">
                          {approvedOrders.length} فرۆشراو
                        </span>
                      </div>
                      <div className="text-2xl lg:text-3xl font-black font-mono text-white tracking-tight">
                        {totalSoldIqd.toLocaleString()} <span className="text-xs font-sans text-[#F5DF97]">دینار</span>
                      </div>
                      <div className="text-xs text-emerald-200 font-mono mt-1 font-bold">
                        بەرامبەر بە: <strong className="text-white">${totalSoldUsd.toLocaleString()} USD</strong>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Pending Revenue */}
                  <div className="bg-white p-5 rounded-3xl border border-amber-200 shadow-sm relative overflow-hidden">
                    <div className="flex items-center justify-between text-xs text-amber-800 font-extrabold mb-2">
                      <span className="flex items-center gap-1.5">
                        <Clock size={15} className="text-amber-600" />
                        <span>لە چاوەڕوانیدایە (Pending)</span>
                      </span>
                      <span className="bg-amber-100 text-amber-900 text-[11px] font-black px-2 py-0.5 rounded-full">
                        {pendingOrders.length} داواکاری
                      </span>
                    </div>
                    <div className="text-2xl font-black font-mono text-amber-950 tracking-tight">
                      {pendingRevenueIqd.toLocaleString()} <span className="text-xs font-sans text-amber-700">دینار</span>
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-1 font-bold">
                      بەرامبەر بە: <strong className="text-amber-800">${pendingRevenueUsd.toLocaleString()} USD</strong>
                    </div>
                  </div>

                  {/* Card 3: Total Orders Count & Breakdown */}
                  <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-500 font-extrabold mb-1 flex items-center justify-between">
                      <span>سەرجەم داواکارییەکان</span>
                      <span className="text-[#122E1F] font-mono font-black">{orders.length} داواکاری</span>
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs font-bold">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200">
                        {approvedOrders.length} پەسەند
                      </span>
                      <span className="px-2.5 py-1 bg-amber-50 text-amber-800 rounded-xl border border-amber-200">
                        {pendingOrders.length} چاوەڕوان
                      </span>
                      <span className="px-2.5 py-1 bg-rose-50 text-rose-800 rounded-xl border border-rose-200">
                        {declinedOrders.length} ڕەتکراو
                      </span>
                    </div>
                  </div>

                  {/* Card 4: Top Sold Countries */}
                  <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-700 font-extrabold mb-2 flex items-center gap-1.5">
                      <Plane size={15} className="text-[#D4AF37]" />
                      <span>فرۆش بەپێی وڵاتەکان</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1">
                      {Object.keys(countrySalesSummary).length === 0 ? (
                        <span className="text-xs text-gray-400">هیچ وڵاتێک نەفرۆشراوە</span>
                      ) : (
                        Object.entries(countrySalesSummary).map(([country, stats]) => (
                          <span
                            key={country}
                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#F4F7F5] border border-gray-200 text-gray-800 px-2 py-0.5 rounded-lg"
                          >
                            <span>{country}:</span>
                            <strong className="text-emerald-700 font-mono">{stats.count}</strong>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Filters, Search & Bulk Actions Bar */}
                <div className="bg-white p-4 rounded-3xl border border-[#122E1F]/10 shadow-sm flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                    
                    {/* Status Tabs */}
                    <div className="flex bg-[#F4F7F5] p-1 rounded-2xl border border-gray-200 w-full md:w-auto overflow-x-auto">
                      <button
                        onClick={() => setOrderStatusFilter('all')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          orderStatusFilter === 'all'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'text-gray-600 hover:text-black'
                        }`}
                      >
                        هەموو ({orders.length})
                      </button>
                      <button
                        onClick={() => setOrderStatusFilter('pending')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                          orderStatusFilter === 'pending'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'text-amber-700 hover:text-black'
                        }`}
                      >
                        <span>لە چاوەڕوانیدایە</span>
                        {pendingOrdersCount > 0 && (
                          <span className="bg-amber-500 text-black text-[10px] font-black px-1.5 py-0.2 rounded-full">
                            {pendingOrdersCount}
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => setOrderStatusFilter('approved')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          orderStatusFilter === 'approved'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'text-emerald-700 hover:text-black'
                        }`}
                      >
                        پەسەندکراو / فرۆشراو ({approvedOrders.length})
                      </button>
                      <button
                        onClick={() => setOrderStatusFilter('declined')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          orderStatusFilter === 'declined'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'text-rose-700 hover:text-black'
                        }`}
                      >
                        ڕەتکراوە ({declinedOrders.length})
                      </button>
                    </div>

                    {/* Search & Quick Clear */}
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <div className="relative flex-1 md:w-72">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          placeholder="گەڕان بەپێی ناو، ژمارە، یان کۆد..."
                          className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2 pl-9 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      {declinedOrders.length > 0 && (
                        <button
                          type="button"
                          onClick={handlePromptClearDeclined}
                          className="px-3 py-2 text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          title="سڕینەوەی هەموو داواکارییە ڕەتکراوەکان"
                        >
                          <Trash2 size={14} />
                          <span className="hidden sm:inline">سڕینەوەی ڕەتکراوەکان</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Batch Selection Bar */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSelectAllFiltered}
                        className="flex items-center gap-2 text-gray-700 font-bold hover:text-black cursor-pointer"
                      >
                        {filteredOrders.length > 0 && filteredOrders.every(o => selectedOrderIds.includes(o.id)) ? (
                          <CheckSquare size={16} className="text-[#122E1F]" />
                        ) : (
                          <Square size={16} className="text-gray-400" />
                        )}
                        <span>دیاریکردنی هەموو ({filteredOrders.length})</span>
                      </button>

                      {selectedOrderIds.length > 0 && (
                        <span className="text-xs bg-[#122E1F] text-[#F5DF97] px-2.5 py-0.5 rounded-full font-bold">
                          {selectedOrderIds.length} دانە هەڵبژێردراوە
                        </span>
                      )}
                    </div>

                    {selectedOrderIds.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const selectedObjects = orders.filter(o => selectedOrderIds.includes(o.id));
                            handleExportCSV(selectedObjects, 'CoachTravel_Selected_Orders');
                          }}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Download size={13} />
                          <span>داگرتنی هەڵبژێردراوەکان</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePromptDeleteBatch}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-black text-xs flex items-center gap-1 cursor-pointer shadow-sm active:scale-95"
                        >
                          <Trash2 size={13} />
                          <span>سڕینەوەی هەڵبژێردراوەکان ({selectedOrderIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleDeselectAll}
                          className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer pr-1"
                        >
                          لابردن
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Orders List */}
                <div className="space-y-4">
                  {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 shadow-sm">
                      <ShoppingBag size={48} className="mx-auto text-gray-300 mb-3" />
                      <h3 className="text-base font-extrabold text-gray-700 mb-1">هیچ داواکارییەک نەدۆزرایەوە</h3>
                      <p className="text-xs text-gray-500">بەپێی فلتەر یان گەڕانەکەت هیچ ئەنجامێک نییە.</p>
                    </div>
                  ) : (
                    filteredOrders.map((order) => {
                      const isSelected = selectedOrderIds.includes(order.id);

                      return (
                        <div
                          key={order.id}
                          className={`bg-white rounded-2xl p-5 border-2 transition-all shadow-sm ${
                            isSelected
                              ? 'border-[#122E1F] ring-2 ring-[#122E1F]/20'
                              : order.status === 'approved'
                              ? 'border-emerald-200 bg-emerald-50/20'
                              : order.status === 'declined'
                              ? 'border-rose-200 bg-rose-50/20'
                              : 'border-amber-300 bg-amber-50/20 shadow-md'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            
                            {/* Order Details, Checkbox & Customer */}
                            <div className="flex items-start gap-3 md:gap-4">
                              {/* Selection Checkbox */}
                              <button
                                type="button"
                                onClick={() => handleToggleSelectOrder(order.id)}
                                className="mt-2 text-gray-400 hover:text-black cursor-pointer shrink-0"
                                title="دیاریکردن بۆ سڕینەوە یان داگرتن"
                              >
                                {isSelected ? (
                                  <CheckSquare size={20} className="text-[#122E1F]" />
                                ) : (
                                  <Square size={20} className="text-gray-300 hover:text-gray-500" />
                                )}
                              </button>

                              {/* Receipt / Source Thumbnail */}
                              {order.receiptUrl ? (
                                <div 
                                  onClick={() => setSelectedReceiptUrl(order.receiptUrl)}
                                  className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden border border-gray-300 shrink-0 cursor-pointer relative group flex items-center justify-center"
                                  title="کرتە بکە بۆ بینینی پسوولە بە گەورەیی"
                                >
                                  <img
                                    src={order.receiptUrl}
                                    alt="Receipt"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                    <Eye size={18} />
                                  </div>
                                </div>
                              ) : (
                                <div 
                                  className="w-20 h-20 bg-emerald-50 rounded-xl border border-emerald-200 shrink-0 flex flex-col items-center justify-center text-[#25D366] text-center p-1"
                                  title="داواکاری واتسئەپ"
                                >
                                  <Smartphone size={24} />
                                  <span className="text-[10px] font-black text-emerald-800 mt-1">واتسئەپ</span>
                                </div>
                              )}

                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-black text-sm bg-gray-100 px-2 py-0.5 rounded text-[#122E1F] flex items-center gap-1">
                                    <span>{order.referenceCode}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyRef(order.referenceCode)}
                                      className="text-gray-500 hover:text-black cursor-pointer"
                                      title="کۆپیکردن"
                                    >
                                      {copiedRef === order.referenceCode ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                    </button>
                                  </span>

                                  <span className="font-extrabold text-sm text-[#0F2218]">{order.userName}</span>
                                  <span className="text-xs text-gray-500 font-mono" dir="ltr">{order.userPhone}</span>

                                  {/* Channel Pill (WhatsApp vs FIB) */}
                                  {order.paymentMethod === 'whatsapp' || !order.receiptUrl ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                                      <Smartphone size={12} className="text-[#25D366]" /> داواکاری واتسئەپ
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
                                      <CreditCard size={12} className="text-[#D4AF37]" /> پارەدانی FIB
                                    </span>
                                  )}

                                  {/* Status Pill */}
                                  {order.status === 'approved' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                                      <CheckCircle2 size={13} /> پەسەندکراو (Sold)
                                    </span>
                                  )}
                                  {order.status === 'declined' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-black">
                                      <XCircle size={13} /> ڕەتکراوە
                                    </span>
                                  )}
                                  {order.status === 'pending' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-black animate-pulse">
                                      <Clock size={13} /> لە چاوەڕوانیدایە
                                    </span>
                                  )}
                                </div>

                                <div className="text-xs font-bold text-[#122E1F]">
                                  🌐 {order.planName} ({order.planCountry}) • <span className="font-mono">{order.planData}</span> • <span className="font-mono">{order.planDays} ڕۆژ</span>
                                </div>

                                <div className="text-xs text-gray-600 flex items-center gap-3">
                                  <span>بڕی پارە: <strong className="text-emerald-700 font-mono">{order.priceIqd.toLocaleString()} IQD</strong> (${order.priceUsd})</span>
                                  <span>•</span>
                                  <span className="text-[11px] text-gray-400 font-mono">
                                    {new Date(order.createdAt).toLocaleString('ku-IQ', { dateStyle: 'short', timeStyle: 'short' })}
                                  </span>
                                </div>

                                {order.adminNotes && (
                                  <div className="text-xs text-emerald-900 bg-emerald-50 p-2 rounded-lg border border-emerald-200 mt-1">
                                    <strong>تێبینی:</strong> {order.adminNotes}
                                  </div>
                                )}

                                {order.declineReason && (
                                  <div className="text-xs text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 mt-1">
                                    <strong>هۆکاری ڕەتکردنەوە:</strong> {order.declineReason}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 self-end lg:self-center">
                              {order.userPhone && (
                                <a
                                  href={`https://wa.me/${order.userPhone.replace(/\D/g, '').startsWith('0') ? '964' + order.userPhone.replace(/\D/g, '').substring(1) : order.userPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`سڵاو بەڕێز ${order.userName}، پەیوەست بە داواکارییە فەرمییەکەت بۆ eSIM بە کۆدی (${order.referenceCode})...`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                                  title="گفتوگۆ لەگەڵ کڕیار لە واتسئەپ"
                                >
                                  <Smartphone size={14} />
                                  <span className="hidden sm:inline">واتسئەپ</span>
                                </a>
                              )}

                              {order.receiptUrl && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceiptUrl(order.receiptUrl)}
                                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                  title="بینینی پسوولە"
                                >
                                  <Eye size={14} />
                                  <span className="hidden sm:inline">پسوولە</span>
                                </button>
                              )}

                              {order.status !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={isProcessingOrder === order.id}
                                  onClick={() => handleApproveOrder(order)}
                                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
                                >
                                  {isProcessingOrder === order.id ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : (
                                    <CheckCircle2 size={14} />
                                  )}
                                  <span>پەسەندکردن (Approve)</span>
                                </button>
                              )}

                              {order.status !== 'declined' && (
                                <button
                                  type="button"
                                  disabled={isProcessingOrder === order.id}
                                  onClick={() => handleOpenDeclineModal(order)}
                                  className="px-3 py-2 bg-rose-100 hover:bg-rose-600 hover:text-white text-rose-700 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <XCircle size={14} />
                                  <span>ڕەتکردنەوە (Decline)</span>
                                </button>
                              )}

                              {order.status === 'approved' ? (
                                <span
                                  className="px-3 py-2 text-emerald-700 bg-emerald-100/70 border border-emerald-300 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm"
                                  title="داواکاری پەسەندکراو پارێزراوە لە سڕینەوە بۆ پاراستنی مێژووی ژمێریاری"
                                >
                                  <ShieldCheck size={16} className="text-emerald-700" />
                                  <span>پارێزراو</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handlePromptDeleteSingle(order)}
                                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                  title="سڕینەوەی ئەم داواکارییە"
                                >
                                  <Trash2 size={17} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* VIEW: USER MANAGEMENT */}
            {activeTab === 'users' && (
              <div>
                <header className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl md:text-4xl font-sans font-extrabold tracking-tight mb-2 text-[#0F2218] uppercase flex items-center gap-3">
                      <Users className="text-[#D4AF37]" size={32} />
                      <span>بەڕێوەبردنی بەکارهێنەران و کڕیاران</span>
                    </h1>
                    <p className="text-sm text-emerald-900/70 font-bold">
                      لیستی هەموو بەکارهێنەرانی تۆمارکراو، مێژووی داواکارییەکان، ژمارەی پەیوەندی و تێبینییەکان
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowAddUserModal(true)}
                      className="bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] px-5 py-3 rounded-2xl font-black text-xs flex items-center gap-2 shadow-md transition-transform active:scale-95 cursor-pointer border border-[#D4AF37]/30"
                    >
                      <UserPlus size={16} />
                      <span>زیادکردنی بەکارهێنەری نوێ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportUsersCSV}
                      className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 px-4 py-3 rounded-2xl font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
                      title="داگرتنی لیستی بەکارهێنەران بە فایلی ئێکسڵ"
                    >
                      <Download size={15} className="text-emerald-700" />
                      <span>داگرتنی ئێکسڵ (CSV)</span>
                    </button>
                  </div>
                </header>

                {/* Users Analytics Bento Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-white p-5 rounded-3xl border border-[#122E1F]/10 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Users size={24} />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 font-bold block">کۆی بەکارهێنەران</span>
                      <span className="text-2xl font-black font-mono text-[#0F2218]">{totalUsersCount}</span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-[#122E1F]/10 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <UserCheck size={24} />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 font-bold block">کڕیارانی چالاک (بە کڕینەوە)</span>
                      <span className="text-2xl font-black font-mono text-amber-800">{usersWithOrdersCount}</span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-[#122E1F]/10 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                      <ShoppingBag size={24} />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 font-bold block">کۆی سیمکارتی فرۆشراو بە ئەندامان</span>
                      <span className="text-2xl font-black font-mono text-blue-800">
                        {enrichedUsers.reduce((sum, u) => sum + u.approvedCount, 0)} دانە
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-[#122E1F]/10 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-900/10 text-emerald-900 flex items-center justify-center shrink-0">
                      <DollarSign size={24} />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 font-bold block">کۆی خەرجی ئەندامان (IQD)</span>
                      <span className="text-xl font-black font-mono text-emerald-800">
                        {totalUserSpendIqd.toLocaleString()} IQD
                      </span>
                    </div>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="bg-white rounded-3xl p-4 md:p-6 border border-[#122E1F]/10 shadow-sm mb-6 space-y-4">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Filters */}
                    <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                      <button
                        type="button"
                        onClick={() => setUserFilter('all')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          userFilter === 'all'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        هەموو بەکارهێنەران ({totalUsersCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => setUserFilter('with_orders')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          userFilter === 'with_orders'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        کڕیارانی خاوەن داواکاری ({usersWithOrdersCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => setUserFilter('no_orders')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          userFilter === 'no_orders'
                            ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        تۆمارکراوی بێ داواکاری ({totalUsersCount - usersWithOrdersCount})
                      </button>
                    </div>

                    {/* Search */}
                    <div className="relative w-full md:w-80">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="گەڕان بەپێی ناوی کڕیار، ژمارە، یان تێبینی..."
                        className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2.5 pl-9 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                </div>

                {/* Users List */}
                <div className="space-y-4">
                  {filteredUsers.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 shadow-sm">
                      <Users size={48} className="mx-auto text-gray-300 mb-3" />
                      <h3 className="text-base font-extrabold text-gray-700 mb-1">هیچ بەکارهێنەرێک نەدۆزرایەوە</h3>
                      <p className="text-xs text-gray-500">بەپێی مەرجەکانی گەڕانەکەت هیچ ئەنجامێک بەردەست نییە.</p>
                    </div>
                  ) : (
                    filteredUsers.map((user) => {
                      const cleanPhone = normalizePhoneNumber(user.phoneNumber);
                      const waPhone = cleanPhone.startsWith('0') ? cleanPhone.slice(1) : cleanPhone;
                      const waLink = `https://wa.me/964${waPhone}`;

                      return (
                        <div
                          key={user.id}
                          className="bg-white rounded-2xl p-5 border border-gray-200 hover:border-[#122E1F]/30 transition-all shadow-sm"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            {/* User Profile Info */}
                            <div className="flex items-start gap-4">
                              {/* Avatar */}
                              <div className="w-12 h-12 rounded-2xl bg-[#122E1F] text-[#F5DF97] font-black text-lg flex items-center justify-center shrink-0 shadow-sm">
                                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <span className="font-black text-base text-[#0F2218]">{user.fullName}</span>
                                  
                                  {user.approvedCount > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                                      <CheckCircle2 size={12} /> کڕیاری پەسەندکراو
                                    </span>
                                  )}

                                  <span className="text-xs text-gray-400 font-mono">
                                    تۆماربووە لە: {new Date(user.createdAt).toLocaleDateString('ku-IQ')}
                                  </span>
                                </div>

                                <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
                                  <span className="font-mono font-bold bg-gray-100 px-2.5 py-1 rounded-lg text-gray-800" dir="ltr">
                                    📱 {formatPhoneForDisplay(user.phoneNumber)}
                                  </span>

                                  {user.password && (
                                    <span className="text-[11px] text-gray-400 font-mono bg-gray-50 px-2 py-0.5 rounded border border-gray-200">
                                      🔑 {user.password}
                                    </span>
                                  )}

                                  <span>•</span>

                                  <span>
                                    کۆی داواکاری: <strong className="font-mono text-gray-900">{user.ordersCount}</strong> دانە
                                  </span>

                                  {user.totalSpentIqd > 0 && (
                                    <>
                                      <span>•</span>
                                      <span>
                                        کۆی کڕین: <strong className="text-emerald-700 font-mono font-black">{user.totalSpentIqd.toLocaleString()} IQD</strong> (${user.totalSpentUsd})
                                      </span>
                                    </>
                                  )}
                                </div>

                                {user.notes && (
                                  <div className="text-xs text-amber-900 bg-amber-50/80 p-2 rounded-xl border border-amber-200/60 mt-2 max-w-xl">
                                    <strong>تێبینی کارگێڕ:</strong> {user.notes}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* User Action Buttons */}
                            <div className="flex items-center gap-2 self-end lg:self-center flex-wrap">
                              {/* View Customer Orders */}
                              <button
                                type="button"
                                onClick={() => setSelectedUserForOrders(user)}
                                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-transform active:scale-95 ${
                                  user.ordersCount > 0
                                    ? 'bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97]'
                                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                }`}
                              >
                                <ShoppingBag size={14} />
                                <span>داواکارییەکان ({user.ordersCount})</span>
                              </button>

                              {/* WhatsApp Contact */}
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noreferrer"
                                className="p-2.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 rounded-xl transition-colors cursor-pointer"
                                title="گفتوگۆی واتسئەپ لەگەڵ ئەم بەکارهێنەرە"
                              >
                                <MessageCircle size={16} />
                              </a>

                              {/* Phone Call */}
                              <a
                                href={`tel:${user.phoneNumber}`}
                                className="p-2.5 bg-gray-100 hover:bg-gray-800 hover:text-white text-gray-700 rounded-xl transition-colors cursor-pointer"
                                title="پەیوەندی تەلەفۆنی"
                              >
                                <PhoneCall size={16} />
                              </a>

                              {/* Edit Customer Profile */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(user)}
                                className="p-2.5 bg-gray-100 hover:bg-[#122E1F] hover:text-[#F5DF97] text-gray-700 rounded-xl transition-colors cursor-pointer"
                                title="دەستکاریکردنی زانیارییەکانی بەکارهێنەر"
                              >
                                <EditIcon size={16} />
                              </button>

                              {/* Delete Customer Account */}
                              <button
                                type="button"
                                onClick={() => setUserToDelete(user)}
                                className="p-2.5 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 rounded-xl transition-colors cursor-pointer"
                                title="سڕینەوەی ئەم بەکارهێنەرە"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* VIEW: VOUCHERS & PROMOS MANAGEMENT */}
            {activeTab === 'vouchers' && (
              <AdminVouchersTab />
            )}

            {/* VIEW: EMPLOYEE VERIFICATION MANAGEMENT */}
            {activeTab === 'employees' && (
              <AdminEmployeesTab />
            )}

            {/* VIEW: SPIN THE WHEEL CODE MANAGEMENT */}
            {activeTab === 'spin_wheel' && (
              <AdminSpinWheelTab />
            )}

            {/* VIEW: QIST STAFF & INSTALLMENT PLANS */}
            {activeTab === 'qist' && (
              <AdminQistTab />
            )}

            {/* VIEW 2: FIB PAYMENT & QR SETTINGS */}
            {activeTab === 'fib_settings' && (
              <div>
                <header className="mb-6 md:mb-8">
                  <h1 className="text-2xl md:text-4xl font-sans font-extrabold tracking-tight mb-2 text-[#0F2218] uppercase flex items-center gap-3">
                    <QrCode className="text-[#D4AF37]" size={32} />
                    <span>ڕێکخستنی پارەدانی FIB و QR</span>
                  </h1>
                  <p className="text-sm text-emerald-900/70 font-bold">
                    بارکردنی وێنەی فەرمی کۆدی FIB QR، ناوی وەرگر و ژمارەی پەیوەندی
                  </p>
                </header>

                <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#122E1F]/10 shadow-sm space-y-6">
                  {/* QR Code Upload Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div>
                      <h3 className="font-extrabold text-base text-[#0F2218] mb-1">
                        وێنەی کۆدی FIB QR (QR Code Image)
                      </h3>
                      <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                        وێنەی ڕاستەقینەی بارکۆدی پارەدانی FIB تایبەت بە کۆچ تراڤڵ لێرە باربکە. کاتێک کڕیار لە ماڵپەڕ دەیەوێت سیمکارت بکڕێت ئەم کۆدەی پیشان دەدرێت.
                      </p>

                      <input
                        type="file"
                        ref={qrFileInputRef}
                        onChange={handleQrUpload}
                        accept="image/*"
                        className="hidden"
                      />

                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => qrFileInputRef.current?.click()}
                          className="bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] px-5 py-3 rounded-xl font-bold text-xs flex items-center gap-2 shadow cursor-pointer"
                        >
                          <Upload size={16} />
                          <span>بارکردن / گۆڕینی وێنەی QR</span>
                        </button>

                        {localSettings.fibSettings?.qrCodeUrl && (
                          <button
                            type="button"
                            onClick={() => setLocalSettings(prev => ({
                              ...prev,
                              fibSettings: {
                                ...prev.fibSettings,
                                qrCodeUrl: ''
                              }
                            }))}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 size={16} />
                            <span>سڕینەوە</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* QR Preview Box */}
                    <div className="flex justify-center md:justify-end">
                      <div className="p-4 bg-[#122E1F] rounded-2xl border-2 border-[#D4AF37] shadow-xl text-center">
                        <div className="bg-white p-3 rounded-xl inline-block mb-2">
                          {localSettings.fibSettings?.qrCodeUrl ? (
                            <img
                              src={localSettings.fibSettings.qrCodeUrl}
                              alt="FIB QR Code Preview"
                              className="w-44 h-44 object-contain rounded-lg"
                            />
                          ) : (
                            <div className="w-44 h-44 bg-gray-100 flex flex-col items-center justify-center text-gray-400 p-2 text-center">
                              <QrCode size={48} className="mb-2 text-gray-300" />
                              <span className="text-[11px] font-bold text-gray-500">کۆدی نموونەیی چالاکە</span>
                              <span className="text-[10px] text-gray-400 mt-1">وێنەی فەرمی FIB باربکە</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs font-black text-[#F5DF97]">
                          {localSettings.fibSettings?.recipientName || 'Coach Travel'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr className="border-gray-100" />

                  {/* Recipient & Account Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-xs font-extrabold text-gray-700">ناوی وەرگر (Recipient Name)</label>
                      <input
                        type="text"
                        value={localSettings.fibSettings?.recipientName || ''}
                        onChange={(e) => setLocalSettings(prev => ({
                          ...prev,
                          fibSettings: {
                            ...prev.fibSettings,
                            recipientName: e.target.value
                          }
                        }))}
                        placeholder="Coach Travel / کۆچ تراڤڵ"
                        className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-extrabold text-gray-700">ژمارەی هەژماری FIB / تێبینی (ئارەزوومەندانە)</label>
                      <input
                        type="text"
                        value={localSettings.fibSettings?.accountNumber || ''}
                        onChange={(e) => setLocalSettings(prev => ({
                          ...prev,
                          fibSettings: {
                            ...prev.fibSettings,
                            accountNumber: e.target.value
                          }
                        }))}
                        placeholder="بۆ نموونە: FIB-994200"
                        className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  {/* WhatsApp Support Number */}
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-gray-700">
                      ژمارەی واتسئەپی فەرمی بۆ ناردنی کۆدی کاراکردنی سیمکارت بە کڕیاران (WhatsApp)
                    </label>
                    <div className="relative">
                      <MessageSquare size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600" />
                      <input
                        type="text"
                        dir="ltr"
                        value={localSettings.esimSettings?.whatsappNumber || '7703330200'}
                        onChange={(e) => setLocalSettings(prev => ({
                          ...prev,
                          esimSettings: {
                            ...prev.esimSettings,
                            whatsappNumber: e.target.value
                          }
                        }))}
                        placeholder="7703330200 یان 9647703330200"
                        className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-3 pl-10 text-sm font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500">
                      کاتێک کڕیار داواکارییەکەی پەسەند دەکرێت، ئەم ژمارەیە پیشان دەدرێت بۆ ئەوەی کۆدی ڕێفرێنسەکەی بۆ بنێرێت.
                    </p>
                  </div>

                  {/* Pricing & Profit Margin Settings */}
                  <div className="bg-[#122E1F]/5 p-5 rounded-2xl border border-[#122E1F]/10 space-y-4">
                    <div className="flex items-center gap-2 text-[#122E1F]">
                      <DollarSign size={18} className="text-[#D4AF37]" />
                      <h4 className="font-extrabold text-sm">ڕێکخستنی نرخ و قازانجی دۆلار لەسەر سیمکارتەکان</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-extrabold text-gray-700">زیادکردنی دۆلار لەسەر هەر پاکێجێک ($)</label>
                        <div className="relative">
                          <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            dir="ltr"
                            value={localSettings.esimSettings?.additionalUsdFee !== undefined ? localSettings.esimSettings.additionalUsdFee : 5}
                            onChange={(e) => setLocalSettings(prev => ({
                              ...prev,
                              esimSettings: {
                                ...prev.esimSettings,
                                additionalUsdFee: parseFloat(e.target.value) || 0
                              }
                            }))}
                            placeholder="5"
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 pl-8 text-sm font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold">بڕی $5 زیاد دەکرێتە سەر هەموو نرخەکان</p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-extrabold text-gray-700">نرخی گۆڕینەوەی $1 بۆ دینار (IQD)</label>
                        <input
                          type="number"
                          step="10"
                          min="1000"
                          dir="ltr"
                          value={localSettings.esimSettings?.usdToIqdRate || 1450}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            esimSettings: {
                              ...prev.esimSettings,
                              usdToIqdRate: parseFloat(e.target.value) || 1450
                            }
                          }))}
                          placeholder="1450"
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                        />
                        <p className="text-[10px] text-gray-500 font-bold">بۆ نموونە: 1450 دینار</p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-extrabold text-gray-700">نرخی گۆڕینەوەی €1 بۆ دۆلار ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.5"
                          dir="ltr"
                          value={localSettings.esimSettings?.eurToUsdRate || 1.09}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            esimSettings: {
                              ...prev.esimSettings,
                              eurToUsdRate: parseFloat(e.target.value) || 1.09
                            }
                          }))}
                          placeholder="1.09"
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                        />
                        <p className="text-[10px] text-gray-500 font-bold">گۆڕینی یۆرۆی سێرڤەر بۆ دۆلار</p>
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="pt-4 flex justify-end">
                    <button
                      type="button"
                      disabled={isSavingSettings}
                      onClick={handleSaveSettings}
                      className="bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-8 py-3.5 rounded-xl font-black text-sm uppercase tracking-wide shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingSettings ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <Check size={18} />
                      )}
                      <span>پاشەکەوتکردنی ڕێکخستنەکانی FIB</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 3: PACKAGES CATALOG */}
            {activeTab === 'packages' && (
              <div>
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 md:gap-8 mb-8 md:mb-12">
                  <div className="text-right">
                    <h1 className="text-2xl md:text-4xl font-sans font-extrabold tracking-tight mb-2 text-[#0F2218] uppercase">
                      بەڕێوەبردنی پاکێجەکان
                    </h1>
                    <p className="text-sm md:text-base text-emerald-900/70 font-bold">
                      بڵاوکردنەوەی خشتەی گەشتە نوێیەکان
                    </p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 md:gap-5 w-full md:w-auto">
                    <button 
                      onClick={handleAddPackageClick}
                      disabled={isUploading}
                      className="bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-6 py-3.5 md:px-8 md:py-4 rounded-xl font-extrabold text-xs md:text-sm uppercase tracking-wide flex items-center justify-center gap-2 md:gap-3 shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      {isUploading ? <Upload size={16} className="animate-bounce md:w-[18px] md:h-[18px]" /> : <Plus size={16} className="md:w-[18px] md:h-[18px]" />}
                      <span className="whitespace-nowrap">{isUploading ? 'خەریکی پاشەکەوتکردنە...' : 'زیادکردنی پاکێج'}</span>
                    </button>
                  </div>
                </header>

                {/* Document Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                  <AnimatePresence mode="popLayout">
                    {pdfList.map((pdf) => (
                      <motion.div 
                        key={pdf.id}
                        layout
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="group bg-white border-2 border-[#122E1F]/10 rounded-2xl p-6 hover:border-[#D4AF37] hover:shadow-2xl transition-all cursor-default flex flex-col items-center justify-center text-center min-h-[300px] relative overflow-hidden"
                      >
                        <div className="mb-4 p-4 bg-[#F4F7F5] rounded-2xl group-hover:bg-[#122E1F]/10 transition-colors">
                          <FileText size={38} className="text-[#CBA135] group-hover:text-[#122E1F] transition-all" />
                        </div>
                        
                        <h3 className="font-extrabold truncate text-lg text-[#0F2218] mb-3 tracking-tight w-full" title={pdf.title}>{pdf.title}</h3>

                        {/* Views Count Badge */}
                        <div className="mb-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#122E1F]/5 border border-[#122E1F]/10 text-xs font-bold text-[#122E1F]">
                          <Eye size={14} className="text-[#CBA135]" />
                          <span>{pdf.views || 0} بینین</span>
                        </div>
                        
                        {pdf.panelTag && (
                          <div className="mb-3">
                            <span className="text-[10px] font-bold text-[#122E1F] bg-[#D4AF37]/20 px-2.5 py-1 rounded-md border border-[#D4AF37]/30">
                              بەش: {pdf.panelTag}
                            </span>
                          </div>
                        )}
                        
                        {pdf.isEidPackage && (
                          <div className="mb-4 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-normal border border-[#D4AF37]/40 bg-[#122E1F] text-[#D4AF37]">
                            {settings?.announcementTitle || 'پاکێجی تایبەت'}
                          </div>
                        )}
                        
                        <div className="flex items-center justify-center gap-2 w-full mt-auto pt-3 border-t border-[#122E1F]/10">
                           <button 
                            onClick={() => onView(pdf)}
                            className="p-2.5 bg-[#122E1F] hover:bg-[#1B402B] text-white rounded-xl border border-[#D4AF37]/30 transition-all shadow-sm cursor-pointer"
                            title="بینین"
                           >
                            <Eye size={18} className="text-[#D4AF37]" />
                           </button>
                           <button 
                            onClick={() => handleEditClick(pdf)}
                            className="p-2.5 bg-[#F4F7F5] hover:bg-[#122E1F] hover:text-white rounded-xl border border-[#122E1F]/15 transition-all text-[#122E1F] shadow-sm cursor-pointer"
                            title="دەستکاریکردنی پاکێج"
                           >
                            <EditIcon size={18} />
                           </button>
                           <button 
                            onClick={() => handleCopyLink(pdf.id)}
                            className="p-2.5 bg-[#F4F7F5] hover:bg-[#122E1F] hover:text-white rounded-xl border border-[#122E1F]/15 transition-all text-[#122E1F] shadow-sm cursor-pointer"
                            title="کۆپی لینکی پاکێج"
                           >
                            {copyingId === pdf.id ? <Check size={18} className="text-emerald-600" /> : <LinkIcon size={18} />}
                           </button>
                           <button 
                            onClick={() => setShowDeleteModal(pdf.id)}
                            className="p-2.5 bg-rose-50 hover:bg-rose-600 hover:text-white rounded-xl border border-rose-200 transition-all text-rose-600 shadow-sm cursor-pointer"
                            title="سڕینەوە"
                           >
                            <Trash2 size={18} />
                           </button>
                        </div>
                      </motion.div>
                    ))}

                    {pdfList.length === 0 && !isUploading && (
                      <div className="col-span-full py-28 border-2 border-dashed border-[#122E1F]/20 rounded-3xl flex flex-col items-center justify-center bg-white">
                        <Database size={56} className="mb-4 text-[#122E1F] opacity-20" />
                        <p className="text-xs uppercase tracking-wide font-sans text-[#122E1F]/60 font-extrabold">پێڕستی پاکێجەکان بەتاڵە</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Decline Reason Modal */}
      <AnimatePresence>
        {decliningOrder && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right"
            >
              <div className="flex items-center gap-3 text-rose-600 mb-3">
                <XCircle size={24} />
                <h3 className="text-lg font-black text-gray-900">ڕەتکردنەوەی داواکاری</h3>
              </div>
              <p className="text-xs text-gray-600 mb-4">
                تکایە هۆکاری ڕەتکردنەوە بنووسە بۆ کڕیار <strong>{decliningOrder.userName}</strong> ({decliningOrder.referenceCode}):
              </p>

              <textarea
                value={declineReasonInput}
                onChange={(e) => setDeclineReasonInput(e.target.value)}
                placeholder="هۆکاری ڕەتکردنەوە لێرە بنووسە..."
                rows={3}
                className="w-full bg-[#F4F7F5] border border-gray-300 rounded-xl p-3 text-xs font-bold focus:outline-none focus:border-rose-500 mb-4"
              />

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setDecliningOrder(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDecline}
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow cursor-pointer"
                >
                  دووپاتکردنەوەی ڕەتکردنەوە
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Order Confirmation Modal (Single / Batch / Declined) */}
      <AnimatePresence>
        {deleteOrderModalTarget && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right"
            >
              <div className="flex items-center gap-3 text-rose-600 mb-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600">
                  <Trash2 size={20} />
                </div>
                <h3 className="text-lg font-black text-gray-900">
                  {deleteOrderModalTarget.type === 'single' && 'سڕینەوەی داواکاری'}
                  {deleteOrderModalTarget.type === 'batch' && `سڕینەوەی ${deleteOrderModalTarget.count} داواکاری`}
                  {deleteOrderModalTarget.type === 'declined' && `سڕینەوەی هەموو داواکارییە ڕەتکراوەکان (${deleteOrderModalTarget.count})`}
                </h3>
              </div>

              {deleteOrderModalTarget.type === 'single' && deleteOrderModalTarget.order && (
                <div className="bg-[#F4F7F5] p-3.5 rounded-2xl border border-gray-200 text-xs space-y-1.5 mb-4">
                  <div className="flex justify-between">
                    <span className="text-gray-500">کۆدی ڕێفرێنس:</span>
                    <strong className="font-mono text-[#122E1F]">{deleteOrderModalTarget.order.referenceCode}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">ناوی کڕیار:</span>
                    <strong className="text-gray-800">{deleteOrderModalTarget.order.userName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">پاکێج و وڵات:</span>
                    <span>{deleteOrderModalTarget.order.planName} ({deleteOrderModalTarget.order.planCountry})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">بڕی پارە:</span>
                    <strong className="text-emerald-700 font-mono">{deleteOrderModalTarget.order.priceIqd.toLocaleString()} IQD</strong>
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-600 mb-6 font-bold leading-relaxed">
                {deleteOrderModalTarget.type === 'single' && 'ئایا دڵنیایت لە سڕینەوەی ئەم داواکارییە بە تەواوی لە سیستەم؟ ئەم کردارە ناگەڕێتەوە.'}
                {deleteOrderModalTarget.type === 'batch' && `ئایا دڵنیایت لە سڕینەوەی هەموو ئەو ${deleteOrderModalTarget.count} داواکارییە هەڵبژێردراوە؟`}
                {deleteOrderModalTarget.type === 'declined' && `ئایا دڵنیایت لە پاککردنەوە و سڕینەوەی هەموو ئەو ${deleteOrderModalTarget.count} داواکارییە ڕەتکراوە لە بنکەدراوە؟`}
              </p>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  disabled={isDeletingOrders}
                  onClick={() => setDeleteOrderModalTarget(null)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={isDeletingOrders}
                  onClick={handleConfirmDelete}
                  className="px-6 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isDeletingOrders ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>خەریکی سڕینەوەیە...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>بیسڕەوە</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Financial & Sales Performance Report Modal */}
      <AnimatePresence>
        {showSalesReportModal && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-2xl border border-[#D4AF37]/30 flex flex-col overflow-hidden text-right"
            >
              {/* Modal Header */}
              <div className="bg-[#122E1F] text-white p-6 border-b border-[#D4AF37]/30 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#F5DF97]">
                    <BarChart3 size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#F5DF97]">ڕاپۆرتی گشتی فرۆشی eSIM</h3>
                    <p className="text-xs text-emerald-100/70">کۆچ تراڤڵ • بەرواری بەرهەمهێنان: {new Date().toLocaleDateString('ku-IQ')}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSalesReportModal(false)}
                  className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                
                {/* Financial Summary Bento */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                    <span className="text-xs text-gray-500 font-bold block mb-1">کۆی گشتی فرۆشراو (Sold IQD)</span>
                    <span className="text-xl font-black font-mono text-emerald-800">{totalSoldIqd.toLocaleString()} IQD</span>
                  </div>
                  <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                    <span className="text-xs text-gray-500 font-bold block mb-1">کۆی داهات بە دۆلار (Sold USD)</span>
                    <span className="text-xl font-black font-mono text-[#122E1F]">${totalSoldUsd.toLocaleString()} USD</span>
                  </div>
                  <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                    <span className="text-xs text-gray-500 font-bold block mb-1">کۆی ژمارەی فرۆشراو</span>
                    <span className="text-xl font-black font-mono text-emerald-700">{approvedOrders.length} دانە سیمکارت</span>
                  </div>
                </div>

                {/* Sales By Country Breakdown */}
                <div>
                  <h4 className="text-sm font-black text-[#0F2218] mb-3 flex items-center gap-2">
                    <Globe size={16} className="text-[#D4AF37]" />
                    <span>داشبۆردی فرۆش بەپێی وڵاتەکان</span>
                  </h4>
                  {Object.keys(countrySalesSummary).length === 0 ? (
                    <p className="text-xs text-gray-400">هیچ فرۆشێکی پەسەندکراو تۆمار نەکراوە.</p>
                  ) : (
                    <div className="border border-gray-200 rounded-2xl overflow-hidden">
                      <table className="w-full text-xs text-right">
                        <thead className="bg-[#122E1F] text-[#F5DF97] font-black">
                          <tr>
                            <th className="p-3">وڵات</th>
                            <th className="p-3">ژمارەی فرۆشراو</th>
                            <th className="p-3">کۆی دینار</th>
                            <th className="p-3">کۆی دۆلار</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {Object.entries(countrySalesSummary).map(([cName, stat], idx) => (
                            <tr key={cName} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                              <td className="p-3 font-bold text-gray-900">{cName}</td>
                              <td className="p-3 font-mono font-black text-emerald-700">{stat.count} دانە</td>
                              <td className="p-3 font-mono font-bold text-gray-800">{stat.totalIqd.toLocaleString()} IQD</td>
                              <td className="p-3 font-mono font-bold text-gray-800">${stat.totalUsd.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Sold Orders Transaction Table */}
                <div>
                  <h4 className="text-sm font-black text-[#0F2218] mb-3 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span>لیستی سەرجەم داواکارییە فرۆشراوەکان ({approvedOrders.length})</span>
                  </h4>
                  {approvedOrders.length === 0 ? (
                    <p className="text-xs text-gray-400">هیچ داواکارییەکی فرۆشراو نییە.</p>
                  ) : (
                    <div className="border border-gray-200 rounded-2xl overflow-x-auto max-h-60">
                      <table className="w-full text-xs text-right whitespace-nowrap">
                        <thead className="bg-gray-100 text-gray-700 font-black sticky top-0">
                          <tr>
                            <th className="p-2.5">ڕێفرێنس</th>
                            <th className="p-2.5">کڕیار</th>
                            <th className="p-2.5">ژمارە</th>
                            <th className="p-2.5">پاکێج</th>
                            <th className="p-2.5">نرخ (IQD)</th>
                            <th className="p-2.5">بەروار</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {approvedOrders.map((ord) => (
                            <tr key={ord.id} className="hover:bg-emerald-50/40">
                              <td className="p-2.5 font-mono font-bold text-[#122E1F]">{ord.referenceCode}</td>
                              <td className="p-2.5 font-bold text-gray-800">{ord.userName}</td>
                              <td className="p-2.5 font-mono text-gray-600" dir="ltr">{ord.userPhone}</td>
                              <td className="p-2.5 text-gray-700">{ord.planName} ({ord.planCountry})</td>
                              <td className="p-2.5 font-mono font-black text-emerald-700">{ord.priceIqd.toLocaleString()}</td>
                              <td className="p-2.5 text-gray-500 font-mono text-[11px]">
                                {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer Controls */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-gray-800 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <FileText size={15} />
                  <span>چاپکردن (Print)</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportCSV(approvedOrders, 'CoachTravel_Sold_Report')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Download size={15} />
                    <span>داگرتنی ئێکسڵ (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSalesReportModal(false)}
                    className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    داخستن
                  </button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full-Screen Receipt Viewer Modal */}
      <AnimatePresence>
        {selectedReceiptUrl && (
          <div className="fixed inset-0 z-[180] bg-black/90 flex items-center justify-center p-4">
            <div className="relative max-w-2xl max-h-[90vh] bg-[#122E1F] p-4 rounded-3xl border-2 border-[#D4AF37] shadow-2xl text-center">
              <button
                type="button"
                onClick={() => setSelectedReceiptUrl(null)}
                className="absolute top-3 left-3 p-2 bg-black/60 text-white rounded-full hover:bg-black cursor-pointer"
              >
                <X size={20} />
              </button>
              <h4 className="text-sm font-black text-[#F5DF97] mb-3">وێنەی پسوولەی پارەدانی بارکراو لەلایەن کڕیار</h4>
              <img
                src={selectedReceiptUrl}
                alt="Payment Receipt Large"
                className="max-h-[75vh] w-auto object-contain rounded-2xl mx-auto border border-white/20"
              />
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Orders History Modal */}
      <AnimatePresence>
        {selectedUserForOrders && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-2xl border border-[#D4AF37]/30 flex flex-col overflow-hidden text-right"
            >
              {/* Header */}
              <div className="bg-[#122E1F] text-white p-6 border-b border-[#D4AF37]/30 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#F5DF97] font-black text-lg">
                    {selectedUserForOrders.fullName ? selectedUserForOrders.fullName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#F5DF97] flex items-center gap-2">
                      <span>مێژووی داواکارییەکانی {selectedUserForOrders.fullName}</span>
                    </h3>
                    <p className="text-xs text-emerald-100/70 font-mono" dir="ltr">
                      📱 {formatPhoneForDisplay(selectedUserForOrders.phoneNumber)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUserForOrders(null)}
                  className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {(() => {
                  const cleanPhone = normalizePhoneNumber(selectedUserForOrders.phoneNumber);
                  const userOrdersList = orders.filter(o => 
                    (o.userId && o.userId === selectedUserForOrders.id) ||
                    (o.userPhone && normalizePhoneNumber(o.userPhone) === cleanPhone)
                  );

                  const approvedList = userOrdersList.filter(o => o.status === 'approved');
                  const spentIqd = approvedList.reduce((sum, o) => sum + (Number(o.priceIqd) || 0), 0);
                  const spentUsd = approvedList.reduce((sum, o) => sum + (Number(o.priceUsd) || 0), 0);

                  return (
                    <>
                      {/* Summary Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                          <span className="text-xs text-gray-500 font-bold block mb-1">کۆی داواکارییەکان</span>
                          <span className="text-xl font-black font-mono text-[#0F2218]">{userOrdersList.length} دانە</span>
                        </div>
                        <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                          <span className="text-xs text-gray-500 font-bold block mb-1">داواکاری پەسەندکراو</span>
                          <span className="text-xl font-black font-mono text-emerald-700">{approvedList.length} دانە</span>
                        </div>
                        <div className="bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                          <span className="text-xs text-gray-500 font-bold block mb-1">کۆی کڕینی تەواوکراو</span>
                          <span className="text-xl font-black font-mono text-emerald-800">{spentIqd.toLocaleString()} IQD</span>
                          <span className="text-xs font-mono text-gray-500 block">(${spentUsd})</span>
                        </div>
                      </div>

                      {/* Orders List */}
                      <div>
                        <h4 className="text-sm font-black text-[#0F2218] mb-3 flex items-center gap-2">
                          <ShoppingBag size={16} className="text-[#D4AF37]" />
                          <span>سەرجەم داواکارییەکانی ئەم بەکارهێنەرە ({userOrdersList.length})</span>
                        </h4>

                        {userOrdersList.length === 0 ? (
                          <div className="bg-gray-50 p-8 rounded-2xl text-center border border-gray-200">
                            <ShoppingBag size={36} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-xs font-bold text-gray-500">ئەم بەکارهێنەرە هێشتا هیچ داواکارییەکی eSIMی تۆمار نەکردووە.</p>
                          </div>
                        ) : (
                          <div className="border border-gray-200 rounded-2xl overflow-hidden">
                            <table className="w-full text-xs text-right whitespace-nowrap">
                              <thead className="bg-[#122E1F] text-[#F5DF97] font-black">
                                <tr>
                                  <th className="p-3">کۆدی ڕێفرێنس</th>
                                  <th className="p-3">پاکێج و وڵات</th>
                                  <th className="p-3">نرخ (IQD)</th>
                                  <th className="p-3">دۆخ</th>
                                  <th className="p-3">بەروار</th>
                                  <th className="p-3 text-center">پسوولە</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {userOrdersList.map((ord, idx) => (
                                  <tr key={ord.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                    <td className="p-3 font-mono font-bold text-gray-900 flex items-center gap-1.5">
                                      <span>{ord.referenceCode}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyRef(ord.referenceCode)}
                                        className="text-gray-400 hover:text-black cursor-pointer"
                                        title="کۆپیکردن"
                                      >
                                        {copiedRef === ord.referenceCode ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                      </button>
                                    </td>
                                    <td className="p-3 font-bold text-gray-800">
                                      {ord.planName} ({ord.planCountry}) • {ord.planData}
                                    </td>
                                    <td className="p-3 font-mono font-black text-emerald-700">
                                      {ord.priceIqd.toLocaleString()} IQD
                                    </td>
                                    <td className="p-3">
                                      {ord.status === 'approved' && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                          <CheckCircle2 size={11} /> پەسەندکراو
                                        </span>
                                      )}
                                      {ord.status === 'declined' && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black">
                                          <XCircle size={11} /> ڕەتکراوە
                                        </span>
                                      )}
                                      {ord.status === 'pending' && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                                          <Clock size={11} /> چاوەڕوانکراو
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-3 text-gray-500 font-mono text-[11px]">
                                      {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                                    </td>
                                    <td className="p-3 text-center">
                                      {ord.receiptUrl ? (
                                        <button
                                          type="button"
                                          onClick={() => setSelectedReceiptUrl(ord.receiptUrl)}
                                          className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg cursor-pointer inline-flex items-center justify-center"
                                          title="بینینی وێنەی پسوولە"
                                        >
                                          <Eye size={14} />
                                        </button>
                                      ) : (
                                        <span className="text-gray-300">-</span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedUserForOrders(null)}
                  className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
                >
                  داخستن
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit User Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-[#D4AF37]/30 text-right space-y-5"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#122E1F] text-[#F5DF97] flex items-center justify-center">
                    <EditIcon size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#0F2218]">دەستکاریکردنی زانیارییەکانی کڕیار</h3>
                    <p className="text-xs text-gray-400">نوێکردنەوەی ناو، ژمارەی مۆبایل، وشەی نهێنی و تێبینی</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="p-1.5 text-gray-400 hover:text-black rounded-lg cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">ناوی تەواوی کڕیار</label>
                  <input
                    type="text"
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    placeholder="بۆ نموونە: ئارام عەلی"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">ژمارەی مۆبایل</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(e.target.value)}
                    placeholder="07701234567"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">وشەی نهێنی (Password)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editUserPassword}
                    onChange={(e) => setEditUserPassword(e.target.value)}
                    placeholder="وشەی نهێنی"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">تێبینی کارگێڕی (Admin Notes - ئارەزوومەندانە)</label>
                  <textarea
                    rows={3}
                    value={editUserNotes}
                    onChange={(e) => setEditUserNotes(e.target.value)}
                    placeholder="تێبینی لەسەر ئەم کڕیارە بنووسە..."
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button
                  type="button"
                  disabled={isSavingUser}
                  onClick={() => {
                    const u = editingUser;
                    setEditingUser(null);
                    setUserToDelete(u);
                  }}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Trash2 size={14} />
                  <span>سڕینەوەی بەکارهێنەر</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isSavingUser}
                    onClick={() => setEditingUser(null)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button
                    type="button"
                    disabled={isSavingUser}
                    onClick={handleSaveEditUser}
                    className="px-6 py-2.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-xl text-xs font-black shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingUser ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>خەریکی پاشەکەوتکردنە...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        <span>پاشەکەوتکردنی گۆڕانکاری</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete User Confirmation Modal */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-[190] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right space-y-5"
            >
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0F2218]">سڕینەوەی هەژماری بەکارهێنەر</h3>
                  <p className="text-xs text-rose-600 font-bold">ئەم کردارە گەڕانەوەی نییە</p>
                </div>
              </div>

              <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-100 space-y-2.5">
                <p className="text-xs text-rose-950 font-bold leading-relaxed">
                  ئایا دڵنیایت لە سڕینەوەی تەواوەتی ئەم بەکارهێنەرە لە سیستەمدا؟
                </p>
                <div className="bg-white p-3 rounded-xl border border-rose-200/60 text-xs space-y-1">
                  <div className="font-black text-[#0F2218]">👤 {userToDelete.fullName}</div>
                  <div className="font-mono text-gray-600" dir="ltr">📱 {formatPhoneForDisplay(userToDelete.phoneNumber)}</div>
                </div>
                <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                  پاش سڕینەوە، هەژمارەکە لە بنکەی دراوە لادەبرێت و کڕیار ناتوانێت بچێتە ژوورەوە.
                </p>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  disabled={isDeletingUser}
                  onClick={() => setUserToDelete(null)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={isDeletingUser}
                  onClick={handleDeleteUser}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-transform active:scale-95"
                >
                  {isDeletingUser ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>خەریکی سڕینەوەیە...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>بەڵێ، بیسڕەوە</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add New User Modal */}
      <AnimatePresence>
        {showAddUserModal && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-[#D4AF37]/30 text-right space-y-5"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#122E1F] text-[#F5DF97] flex items-center justify-center">
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#0F2218]">زیادکردنی بەکارهێنەری نوێ</h3>
                    <p className="text-xs text-gray-400">تۆمارکردنی هەژماری نوێ بۆ کڕیار لە سیستەمدا</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="p-1.5 text-gray-400 hover:text-black rounded-lg cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">ناوی تەواوی کڕیار *</label>
                  <input
                    type="text"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="بۆ نموونە: کاروان ئەحمەد"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">ژمارەی مۆبایل *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newUserPhone}
                    onChange={(e) => setNewUserPhone(e.target.value)}
                    placeholder="07701234567"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">وشەی نهێنی (Default Password)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">تێبینی کارگێڕی (Admin Notes - ئارەزوومەندانە)</label>
                  <textarea
                    rows={3}
                    value={newUserNotes}
                    onChange={(e) => setNewUserNotes(e.target.value)}
                    placeholder="تێبینی لەسەر ئەم کڕیارە بنووسە..."
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-gray-100">
                <button
                  type="button"
                  disabled={isCreatingUser}
                  onClick={() => setShowAddUserModal(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={isCreatingUser}
                  onClick={handleCreateNewUser}
                  className="px-6 py-2.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-xl text-xs font-black shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isCreatingUser ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>خەریکی دروستکردنە...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} />
                      <span>تۆمارکردنی بەکارهێنەر</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload Title Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUploadModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-brand-bg border border-brand-border rounded-2xl p-6 w-full max-w-lg relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]"
              dir="rtl"
            >
              <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-10">
                <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-accent/20 text-brand-accent rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={24} className="md:w-7 md:h-7" />
                </div>
                <div>
                  <h2 className="text-lg md:text-2xl font-sans text-brand-text font-black uppercase tracking-tight">زانیاریی پاکێج</h2>
                  <p className="text-[9px] md:text-xs uppercase tracking-normal opacity-40 font-sans font-bold">خشتەی میتاداتای دیاری بکە</p>
                </div>
              </div>

                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">ناونیشانی پاکێج (ناوی گەشت)</label>
                    <input 
                      type="text" 
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="بۆ نموونە: گەشتی مالدیڤی ناوازە"
                      autoFocus
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 md:px-6 md:py-5 text-sm md:text-base font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">لینکی PDF (Google Drive یان بەستەری تر)</label>
                    <div className="relative">
                      <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-accent opacity-50" />
                      <input 
                        type="url" 
                        dir="ltr"
                        value={pdfExternalUrl}
                        onChange={(e) => {
                          setPdfExternalUrl(e.target.value);
                        }}
                        placeholder="https://drive.google.com/file/..."
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 pl-10 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                      />
                    </div>

                    <p className="text-[8px] md:text-[9px] opacity-30 font-bold uppercase leading-relaxed font-sans mr-1 pt-2">دڵنیابەرەوە لینکەکە بۆ هەموان دەستکراوە بێت (Public).</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-brand-bg rounded-xl border border-brand-border">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-brand-text">پاکێجی تایبەتی جەژن</span>
                      <span className="text-[10px] text-brand-muted uppercase font-bold tracking-normal">پیشاندان لە پانێڵی جەژن</span>
                    </div>
                    <button 
                      onClick={() => setIsEidPackage(!isEidPackage)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${isEidPackage ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isEidPackage ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>

                  {localSettings.panels && localSettings.panels.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">بەستنەوە بە پانێڵێکی تایبەت</label>
                      <select 
                        value={selectedPanelTag}
                        onChange={(e) => setSelectedPanelTag(e.target.value)}
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text shadow-inner"
                      >
                        <option value="">هیچ (بەشە گشتییەکە)</option>
                        {localSettings.panels.map(panel => (
                          <option key={panel.id} value={panel.tag}>{panel.title}</option>
                        ))}
                      </select>
                    </div>
                  )}

                </div>

                <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 md:pt-6">
                   {isUploading ? (
                     <div className="w-full flex flex-col items-center justify-center py-8 space-y-6">
                       <div className="relative">
                         <motion.div 
                           className="w-16 h-16 border-4 border-brand-accent/20 border-t-brand-accent rounded-full"
                           animate={{ rotate: 360 }}
                           transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                         />
                         <div className="absolute inset-0 flex items-center justify-center">
                           <FileText size={20} className="text-brand-accent" />
                         </div>
                       </div>
                       <div className="text-center space-y-2">
                         <span className="text-sm font-bold uppercase tracking-normal text-brand-accent block animate-pulse">خەریکی بارکردنی فایلەکەین...</span>
                         <p className="text-[10px] opacity-40 font-bold uppercase tracking-tight">تکایە لاپەڕەکە دامەخە تا پڕۆسەکە تەواو دەبێت</p>
                       </div>
                     </div>
                   ) : (
                     <>
                       <button 
                        onClick={() => setShowUploadModal(false)}
                        className="flex-1 px-6 py-4 md:px-8 md:py-5 rounded-xl text-xs font-bold uppercase tracking-normal border border-white/10 hover:bg-white/5 transition-all order-2 sm:order-1"
                      >
                        پاشگەزبوونەوە
                      </button>
                      <button 
                        onClick={confirmUpload}
                        className="flex-2 px-6 py-4 md:px-8 md:py-5 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-xl shadow-amber-900/30 transition-all active:scale-95 order-1 sm:order-2"
                      >
                        تەواوکردنی بارکردن
                      </button>
                    </>
                   )}
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Package Modal */}
      <AnimatePresence>
        {showEditModal && editingPdf && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-brand-bg border border-brand-border rounded-2xl p-6 w-full max-w-lg relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]"
              dir="rtl"
            >
              <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-10">
                <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-accent/20 text-brand-accent rounded-xl flex items-center justify-center shrink-0">
                  <EditIcon size={24} className="md:w-7 md:h-7" />
                </div>
                <div>
                  <h2 className="text-lg md:text-2xl font-sans text-brand-text font-black uppercase tracking-tight">دەستکاریکردنی پاکێج</h2>
                  <p className="text-[9px] md:text-xs uppercase tracking-normal opacity-40 font-sans font-bold">نوێکردنەوەی زانیارییەکانی پاکێج</p>
                </div>
              </div>

                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">ناونیشانی پاکێج (ناوی گەشت)</label>
                    <input 
                      type="text" 
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="بۆ نموونە: گەشتی مالدیڤی ناوازە"
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 md:px-6 md:py-5 text-sm md:text-base font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">لینکی PDF (Google Drive یان بەستەری تر)</label>
                    <div className="relative">
                      <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-accent opacity-50" />
                      <input 
                        type="url" 
                        dir="ltr"
                        value={editExternalUrl}
                        onChange={(e) => setEditExternalUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/..."
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 pl-10 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-brand-bg rounded-xl border border-brand-border">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-brand-text">پاکێجی تایبەتی جەژن</span>
                      <span className="text-[10px] text-brand-muted uppercase font-bold tracking-normal">پیشاندان لە پانێڵی جەژن</span>
                    </div>
                    <button 
                      onClick={() => setEditIsEidPackage(!editIsEidPackage)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${editIsEidPackage ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${editIsEidPackage ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>

                  {localSettings.panels && localSettings.panels.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">بەستنەوە بە پانێڵێکی تایبەت</label>
                      <select 
                        value={editSelectedPanelTag}
                        onChange={(e) => setEditSelectedPanelTag(e.target.value)}
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text shadow-inner"
                      >
                        <option value="">هیچ (بەشە گشتییەکە)</option>
                        {localSettings.panels.map(panel => (
                          <option key={panel.id} value={panel.tag}>{panel.title}</option>
                        ))}
                      </select>
                    </div>
                  )}

                </div>

                <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 md:pt-6">
                   <button 
                    onClick={() => setShowEditModal(false)}
                    className="flex-1 px-6 py-4 md:px-8 md:py-5 rounded-xl text-xs font-bold uppercase tracking-normal border border-white/10 hover:bg-white/5 transition-all order-2 sm:order-1"
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button 
                    onClick={confirmEdit}
                    disabled={isUploading}
                    className="flex-2 px-6 py-4 md:px-8 md:py-5 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-xl shadow-amber-900/30 transition-all active:scale-95 order-1 sm:order-2 disabled:opacity-50"
                  >
                    {isUploading ? 'خەریکی نوێکردنەوەیە...' : 'نوێکردنەوەی پاکێج'}
                  </button>
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-brand-bg border border-brand-border rounded-2xl p-6 w-full max-w-sm relative z-10 shadow-2xl text-center"
              dir="rtl"
            >
              <div className="w-12 h-12 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={24} />
              </div>
              <h2 className="text-lg font-bold text-brand-text mb-2">سڕینەوەی پاکێج</h2>
              <p className="text-xs text-brand-muted mb-6">ئایا دڵنیایت لە سڕینەوەی ئەم پاکێجە؟ ئەم کردارە ناگەڕێتەوە.</p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-normal border border-brand-border hover:bg-brand-surface transition-all"
                >
                  پاشگەزبوونەوە
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-lg shadow-rose-900/20 transition-all active:scale-95"
                >
                  بیسڕەوە
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettingsModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-brand-bg border border-brand-border rounded-2xl p-6 md:p-8 w-full max-w-2xl relative z-10 shadow-2xl max-h-[90vh] flex flex-col"
              dir="rtl"
            >
              <div className="flex items-center justify-between border-b border-brand-border pb-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-surface rounded-xl text-brand-accent">
                    <SettingsIcon size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-brand-text">ڕێکخستنی پانێڵەکان و ئاگاداری</h2>
                    <p className="text-xs text-brand-muted">بەڕێوەبردنی بەشە جیاوازەکان و پانێڵی تایبەتی جەژن</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSettingsModal(false)}
                  className="p-2 text-brand-muted hover:text-brand-text rounded-lg hover:bg-brand-surface transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-6 pr-1 pl-1">
                {/* Eid / Main Announcement */}
                <div className="p-6 bg-white rounded-2xl border border-brand-border space-y-4 shadow-sm">
                  <div className="flex items-center justify-between border-b border-brand-border pb-4">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center">
                          <Sparkles size={16} />
                        </div>
                        <div className="flex flex-col">
                          <h3 className="font-bold text-brand-text leading-none">پانێڵی تایبەتی جەژن / ڕیکلام</h3>
                          <span className="text-[9px] text-brand-muted uppercase font-bold mt-1">پیشاندانی پانێڵی سەرەکی لە سەرەوەی ماڵپەڕ</span>
                        </div>
                     </div>
                     <button 
                      onClick={() => setLocalSettings(prev => ({ ...prev, showAnnouncement: !prev.showAnnouncement }))}
                      className={`w-12 h-6 rounded-full transition-colors relative ${localSettings.showAnnouncement ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${localSettings.showAnnouncement ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ناونیشانی پانێڵ</label>
                      <input 
                        type="text"
                        value={localSettings.announcementTitle}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementTitle: e.target.value }))}
                        className="w-full bg-white border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ڕەنگ</label>
                       <div className="flex gap-2">
                          <input 
                            type="color"
                            value={localSettings.announcementColor || '#e11d48'}
                            onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementColor: e.target.value }))}
                            className="w-10 h-10 rounded border border-brand-border bg-transparent p-0 cursor-pointer"
                          />
                          <input 
                            type="text"
                            value={localSettings.announcementColor || '#e11d48'}
                            onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementColor: e.target.value }))}
                            className="flex-1 bg-white border border-brand-border rounded-lg px-3 py-2 text-xs font-mono font-bold focus:border-brand-accent outline-none"
                          />
                       </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">دەقی پانێڵ</label>
                    <textarea 
                      value={localSettings.announcementText}
                      onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementText: e.target.value }))}
                      className="w-full bg-white border border-brand-border rounded-lg px-4 py-2 text-sm font-bold focus:border-brand-accent outline-none h-16 resize-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">بەستەری تایبەتی دەرەکی (کۆنترۆڵکردنی لینک)</label>
                    <input 
                      type="url"
                      placeholder="https://..."
                      value={localSettings.announcementLink || ''}
                      onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementLink: e.target.value }))}
                      className="w-full bg-white border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                    />
                  </div>
                </div>

                {/* Additional Panels */}
                {localSettings.panels?.map((panel) => (
                  <motion.div 
                    key={panel.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-white rounded-2xl border border-brand-border space-y-4 shadow-sm relative group/panel"
                  >
                    <button 
                      onClick={() => removePanel(panel.id)}
                      className="absolute left-4 top-4 p-2 text-brand-muted hover:text-red-600 opacity-0 group-hover/panel:opacity-100 transition-all cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>

                    <div className="flex items-center justify-between border-b border-brand-border pb-4">
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: panel.color }}>
                            <SettingsIcon size={16} />
                          </div>
                          <div className="flex flex-col">
                            <h3 className="font-bold text-brand-text leading-none">{panel.title}</h3>
                            <span className="text-[9px] text-brand-muted uppercase font-bold mt-1">Tag: {panel.tag}</span>
                          </div>
                       </div>
                       <button 
                        onClick={() => updatePanel(panel.id, { isActive: !panel.isActive })}
                        className={`w-12 h-6 rounded-full transition-colors relative ${panel.isActive ? 'bg-brand-accent' : 'bg-brand-border'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${panel.isActive ? 'left-1' : 'left-7'}`} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ناوی پانێڵ</label>
                        <input 
                          type="text"
                          value={panel.title}
                          onChange={(e) => updatePanel(panel.id, { title: e.target.value })}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ڕەنگ</label>
                         <div className="flex gap-2">
                            <input 
                              type="color"
                              value={panel.color}
                              onChange={(e) => updatePanel(panel.id, { color: e.target.value })}
                              className="w-10 h-10 rounded border border-brand-border bg-transparent p-0 cursor-pointer"
                            />
                            <input 
                              type="text"
                              value={panel.color}
                              onChange={(e) => updatePanel(panel.id, { color: e.target.value })}
                              className="flex-1 bg-brand-surface border border-brand-border rounded-lg px-3 py-2 text-xs font-mono font-bold focus:border-brand-accent outline-none"
                            />
                         </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">دەقی پانێڵ</label>
                      <textarea 
                        value={panel.text}
                        onChange={(e) => updatePanel(panel.id, { text: e.target.value })}
                        className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2 text-sm font-bold focus:border-brand-accent outline-none h-16 resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">بەستەری تایبەتی دەرەکی بۆ ئەم پانێڵە (Custom Link)</label>
                      <input 
                        type="url"
                        placeholder="https://..."
                        value={panel.customLink || ''}
                        onChange={(e) => updatePanel(panel.id, { customLink: e.target.value })}
                        className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                      />
                    </div>
                  </motion.div>
                ))}

                <button 
                  onClick={addPanel}
                  className="w-full py-4 border-2 border-dashed border-brand-border rounded-2xl text-xs font-bold uppercase tracking-wide text-brand-muted hover:text-brand-text hover:border-brand-accent transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus size={16} />
                  <span>زیادکردنی پانێڵی نوێ</span>
                </button>
              </div>

              <div className="pt-4 border-t border-brand-border mt-6 flex justify-end gap-3">
                 <button 
                  onClick={() => setShowSettingsModal(false)}
                  className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-normal border border-brand-border hover:bg-brand-surface transition-all cursor-pointer"
                >
                  داخستن
                </button>
                <button 
                  onClick={handleSaveSettings}
                  disabled={isSavingSettings}
                  className="px-8 py-3 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-lg shadow-amber-900/20 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingSettings ? 'خەریکی پاشەکەوتکردنە...' : 'پاشەکەوتکردنی هەموو گۆڕانکارییەکان'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
