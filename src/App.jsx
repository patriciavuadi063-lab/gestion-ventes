
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  Home,
  ShoppingBag,
  ClipboardList,
  Package,
  Users,
  Truck,
  Megaphone,
  Receipt,
  CircleDollarSign,
  BarChart3,
  Settings,
  Search,
  Plus,
  Download,
  Upload,
  Eye,
  Edit2,
  Trash2,
  X,
  ArrowLeft,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Shield,
  RefreshCw,
  Lock,
  Key,
  MessageCircle,
  FileText,
  Layers,
  CreditCard,
  TrendingUp,
  Send,
  Camera,
  LogOut,
  Bike,
  DollarSign,
  Copy,
  Printer,
  Briefcase,
  UserCheck,
  Cloud,
  Wifi,
  WifiOff,
  Check,
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
} from 'lucide-react';

// ============================================================================
// CONSTANTES & UTILITAIRES
// ============================================================================
const STORAGE_KEY_DATA = 'aven_business_full_data_v3';
const STORAGE_KEY_FB_CONFIG = 'aven_business_firebase_config_v1';
const TODAY_STR = '02/12/2026';

const formatFC = (amount) => {
  const num = Math.round(Number(amount) || 0);
  return num.toLocaleString('fr-FR').replace(/\s/g, ' ') + ' FC';
};

const formatUSD = (amountFC, rate = 2850) => {
  const usd = (Number(amountFC) || 0) / (Number(rate) || 2850);
  return '$' + usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const getInitials = (name) => {
  if (!name) return 'TV';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Compression automatique d'image en base64 pour un chargement fluide sur téléphone & ordinateur
const compressImageToBase64 = (file, maxWidth = 420) => {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new window.Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, maxWidth / (img.width || 1));
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          } catch (canvasErr) {
            reject(canvasErr);
          }
        };
        img.onerror = reject;
        img.src = event.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    } catch (err) {
      reject(err);
    }
  });
};

// ============================================================================
// DONNÉES INITIALES PAR DÉFAUT & ÉTAT VIERGE ("DÉMARRER À ZÉRO")
// ============================================================================
const INITIAL_DATA = {
  ownerName: 'Tricia Vuadi',
  adminProfile: {
    fullName: 'Tricia Vuadi',
    role: 'Fondatrice & Administratrice Générale',
    bio: 'Entrepreneure passionnée par le commerce moderne, la relation client et la structuration digitale des activités commerciales. À la tête d’AVEN Business, je pilote la stratégie, les approvisionnements, la relation client et le développement de la marque avec rigueur et exigence.',
    vision: 'Bâtir une maison de commerce fiable, agile et connectée, où chaque détail compte — de la sélection des articles jusqu’à la satisfaction du client.',
    phone: '+243 991 234 567',
    email: 'avenbusiness@gmail.com',
    city: 'Kinshasa, République Démocratique du Congo',
    photo: '',
  },
  auth: {
    email: 'avenbusiness@gmail.com',
    pin: '2026',
    autoLockOnLeave: true,
  },
  company: {
    name: 'Aven Business',
    sector: 'Commerce général, Mode & E-commerce',
    currency: 'FC',
    exchangeRate: 2850,
    showUsdEquivalent: true,
    address: 'Kinshasa, République Démocratique du Congo',
    phone: '+243 991 234 567',
    email: 'avenbusiness@gmail.com',
    slogan: 'Make every detail count',
    website: 'www.aven-business.com',
    rccm: 'CD/KIN/RCCM/25-B-01234',
    monthlyGoal: 2000000,
    description:
      'AVEN Business est une entreprise commerciale dédiée à la vente d’articles sélectionnés avec soin (mode, accessoires, chaussures, beauté et articles du quotidien), alliant proximité client, suivi rigoureux des stocks et présence active sur les réseaux sociaux.',
    mission:
      'Offrir des produits de qualité à des prix accessibles, garantir un suivi transparent des commandes et livraisons, et centraliser la gestion commerciale en un seul outil.',
    logo: '',
  },
  categories: [
    { id: 'cat-1', name: 'Vêtements', color: '#D4AF7A' },
    { id: 'cat-2', name: 'Chaussures', color: '#4E8D68' },
    { id: 'cat-3', name: 'Sacs', color: '#C86D51' },
    { id: 'cat-4', name: 'Accessoires', color: '#7D6B91' },
    { id: 'cat-5', name: 'Beauté & Soins', color: '#B88A44' },
  ],
  users: [
    {
      id: 'u-1',
      name: 'Tricia Vuadi',
      email: 'avenbusiness@gmail.com',
      role: 'Administrateur',
      status: 'Actif',
    },
    {
      id: 'u-2',
      name: 'Marie L.',
      email: 'mariel@gmail.com',
      role: 'Gestionnaire',
      status: 'Actif',
    },
  ],
  products: [
    {
      id: 'prod-1',
      ref: 'SAC-001',
      name: 'Sac à main classique Noir & Or',
      category: 'Sacs',
      buyPrice: 28500,
      sellPrice: 55000,
      stock: 14,
      alertThreshold: 5,
      supplier: 'CN Fashion (Chine)',
      location: 'Boutique Principale',
      image: '',
      description: 'Sac à main structuré finition soignée avec fermoir doré et bandoulière.',
      addedAt: '01/12/2026',
    },
    {
      id: 'prod-2',
      ref: 'ROB-002',
      name: 'Robe longue élégante Soirée',
      category: 'Vêtements',
      buyPrice: 34000,
      sellPrice: 65000,
      stock: 12,
      alertThreshold: 5,
      supplier: 'Istanbul Style (Turquie)',
      location: 'Boutique Principale',
      image: '',
      description: 'Robe longue fluide coupe élégante.',
      addedAt: '01/12/2026',
    },
    {
      id: 'prod-3',
      ref: 'CHA-003',
      name: 'Baskets tendance Blanc Pur',
      category: 'Chaussures',
      buyPrice: 38000,
      sellPrice: 70000,
      stock: 4,
      alertThreshold: 5,
      supplier: 'Yiwu Fashion Co.',
      location: 'Boutique Principale',
      image: '',
      description: 'Baskets légères et confortables pour un usage quotidien.',
      addedAt: '30/11/2026',
    },
    {
      id: 'prod-4',
      ref: 'ACC-004',
      name: 'Lunettes de soleil Écaille UV400',
      category: 'Accessoires',
      buyPrice: 14000,
      sellPrice: 30000,
      stock: 20,
      alertThreshold: 6,
      supplier: 'Global Import',
      location: 'Vitrine A',
      image: '',
      description: 'Monture élégante avec protection solaire UV400.',
      addedAt: '29/11/2026',
    },
  ],
  clients: [
    {
      id: 'cli-1',
      name: 'Sarah M.',
      phone: '+243 991 234 567',
      email: 'sarah@gmail.com',
      address: 'Kinshasa, Gombe',
      lastOrder: '02/12/2026',
      totalSpent: 125000,
      status: 'Actif',
      joinedAt: '12/11/2026',
      notes: 'Cliente fidèle via WhatsApp.',
    },
    {
      id: 'cli-2',
      name: 'Grâce K.',
      phone: '+243 987 654 321',
      email: 'gracek@gmail.com',
      address: 'Kinshasa, Ngaliema',
      lastOrder: '01/12/2026',
      totalSpent: 75000,
      status: 'En attente',
      joinedAt: '20/11/2026',
      notes: 'Solde à régler à la livraison.',
    },
  ],
  suppliers: [
    {
      id: 'sup-1',
      name: 'Yiwu Fashion Co.',
      country: 'Chine',
      specialty: 'Chaussures & Prêt-à-porter',
      contact: '+86 138 5790 2211',
      email: 'export@yiwufashion.cn',
      totalOrders: 1,
      totalAmount: 770000,
      status: 'Actif',
    },
    {
      id: 'sup-2',
      name: 'Istanbul Style',
      country: 'Turquie',
      specialty: 'Robes & Mode féminine',
      contact: '+90 212 555 8899',
      email: 'sales@istanbulstyle.tr',
      totalOrders: 0,
      totalAmount: 0,
      status: 'Actif',
    },
  ],
  sales: [
    {
      id: 'V-001',
      clientId: 'cli-1',
      clientName: 'Sarah M.',
      clientPhone: '+243 991 234 567',
      date: '02/12/2026',
      time: '14:15',
      items: [
        { productId: 'prod-1', name: 'Sac à main classique Noir & Or', category: 'Sacs', image: '', qty: 1, price: 55000 },
        { productId: 'prod-2', name: 'Robe longue élégante Soirée', category: 'Vêtements', image: '', qty: 1, price: 65000 },
      ],
      discount: 0,
      deliveryFee: 5000,
      total: 125000,
      paid: 125000,
      status: 'Payé',
      paymentMethod: 'Mobile Money',
      payments: [
        { date: '02/12/2026 14:15', amount: 125000, method: 'Mobile Money', note: 'Paiement complet' },
      ],
    },
    {
      id: 'V-002',
      clientId: 'cli-2',
      clientName: 'Grâce K.',
      clientPhone: '+243 987 654 321',
      date: '01/12/2026',
      time: '16:40',
      items: [
        { productId: 'prod-3', name: 'Baskets tendance Blanc Pur', category: 'Chaussures', image: '', qty: 1, price: 70000 },
      ],
      discount: 0,
      deliveryFee: 5000,
      total: 75000,
      paid: 40000,
      status: 'Partiel',
      paymentMethod: 'Espèces',
      payments: [
        { date: '01/12/2026 16:40', amount: 40000, method: 'Espèces', note: 'Acompte reçu' },
      ],
    },
  ],
  deliveries: [
    {
      id: 'LIV-001',
      saleId: 'V-001',
      clientName: 'Sarah M.',
      clientPhone: '+243 991 234 567',
      address: 'Gombe, Kinshasa',
      courierName: 'Patrick Moto',
      courierPhone: '+243 810 445 889',
      deliveryFee: 5000,
      amountToCollect: 0,
      collectedByCourier: true,
      status: 'Livré',
      date: '02/12/2026',
      itemsSummary: 'Sac à main classique, Robe longue',
    },
    {
      id: 'LIV-002',
      saleId: 'V-002',
      clientName: 'Grâce K.',
      clientPhone: '+243 987 654 321',
      address: 'Ngaliema, Kinshasa',
      courierName: 'Junior Express',
      courierPhone: '+243 822 331 900',
      deliveryFee: 5000,
      amountToCollect: 35000,
      collectedByCourier: false,
      status: 'En route',
      date: '02/12/2026',
      itemsSummary: 'Baskets tendance Blanc Pur',
    },
  ],
  orders: [
    {
      id: 'CMD-2026-0012',
      type: 'Fournisseur',
      partner: 'Yiwu Fashion Co.',
      location: 'Chine',
      date: '01/12/2026 10:24',
      expectedDate: '12/12/2026',
      paymentMethod: 'Virement bancaire',
      ref: 'YWF-2026-4587',
      subtotal: 650000,
      shipping: 80000,
      importFee: 40000,
      total: 770000,
      status: 'En cours',
      step: 2,
      items: [
        { productId: 'prod-1', name: 'Sac à main classique Noir & Or', category: 'Sacs', image: '', qty: 10, unitPrice: 28500 },
        { productId: 'prod-3', name: 'Baskets tendance Blanc Pur', category: 'Chaussures', image: '', qty: 10, unitPrice: 36500 },
      ],
    },
  ],
  conversations: [
    {
      id: 'conv-1',
      clientName: 'Marie L.',
      phone: '+243 821 234 567',
      channel: 'WhatsApp',
      unread: 2,
      status: 'Intéressé',
      lastTime: '15:20',
      messages: [
        { id: 'm1', sender: 'client', text: 'Bonjour ! Est-ce que le Sac à main classique Noir & Or est toujours disponible ?', time: '15:18' },
        { id: 'm2', sender: 'client', text: 'Et la livraison sur Gombe coûte combien ?', time: '15:20' },
      ],
    },
    {
      id: 'conv-2',
      clientName: 'Prisca B.',
      phone: '+243 997 112 338',
      channel: 'TikTok',
      unread: 1,
      status: 'Nouveau',
      lastTime: '14:45',
      messages: [
        { id: 'm1', sender: 'client', text: 'J’ai vu votre vidéo TikTok sur la robe longue élégante ! Quel est le prix ?', time: '14:45' },
      ],
    },
    {
      id: 'conv-3',
      clientName: 'Clarisse M.',
      phone: '+243 896 443 221',
      channel: 'Facebook',
      unread: 0,
      status: 'À relancer',
      lastTime: 'Hier',
      messages: [
        { id: 'm1', sender: 'client', text: 'Je voudrais commander les baskets blanches.', time: 'Hier 18:10' },
        { id: 'm2', sender: 'me', text: 'Bonjour Clarisse ! Elles sont à 70 000 FC. Souhaitez-vous une livraison ?', time: 'Hier 18:15' },
      ],
    },
    {
      id: 'conv-4',
      clientName: 'Déborah K.',
      phone: '+243 813 887 990',
      channel: 'Instagram',
      unread: 1,
      status: 'Discussion',
      lastTime: '12:10',
      messages: [
        { id: 'm1', sender: 'client', text: 'Bonjour, acceptez-vous Mobile Money à la livraison ?', time: '12:10' },
      ],
    },
  ],
  campaigns: [
    {
      id: 'camp-1',
      name: 'Collection Décembre - Réseaux',
      subtitle: 'WhatsApp, Facebook, Instagram & TikTok',
      category: 'Sacs',
      platform: 'Facebook, Instagram & TikTok',
      budget: 50000,
      spent: 35000,
      leads: 24,
      salesCount: 5,
      revenue: 275000,
      status: 'Active',
    },
  ],
  transactions: [
    { id: 'TR-001', date: '02/12/2026 14:15', type: 'Encaissement', description: 'Vente #V-001 (Sarah M.)', category: 'Ventes', amount: 125000 },
    { id: 'TR-002', date: '01/12/2026 16:40', type: 'Encaissement', description: 'Acompte Vente #V-002 (Grâce K.)', category: 'Ventes', amount: 40000 },
    { id: 'TR-003', date: '01/12/2026 10:00', type: 'Dépense', description: 'Campagne réseaux sociaux', category: 'Marketing', amount: 35000 },
  ],
};

// État vierge ("Démarrer à zéro") qui préserve le profil entreprise, l'administratrice et la sécurité
const createEmptyBusinessState = (currentData) => ({
  ...currentData,
  products: [],
  clients: [],
  suppliers: [],
  sales: [],
  deliveries: [],
  orders: [],
  conversations: [],
  campaigns: [],
  transactions: [],
});

// ============================================================================
// CONNEXION FIREBASE (AVEC FALLBACK LOCAL AUTOMATIQUE)
// ============================================================================
const parseFirebaseConfig = () => {
  try {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
      const parsed = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  } catch (e) {
    console.warn('Config environnement Firebase absente ou invalide:', e);
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY_FB_CONFIG);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  } catch (e) {
    console.warn('Config locale Firebase invalide:', e);
  }
  return null;
};

const getAppId = () => {
  if (typeof __app_id !== 'undefined' && __app_id) return __app_id;
  return 'aven-business-prod';
};

// ============================================================================
// LOGO SVG AVEN & VISUEL PRODUIT AVEC PHOTO
// ============================================================================
const AvenLogo = ({ size = 'md', showSlogan = true, logoUrl = '' }) => {
  const dims = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';
  return (
    <div className="flex items-center gap-3 select-none">
      <div className={`${dims} relative flex items-center justify-center shrink-0 rounded-xl overflow-hidden`}>
        {logoUrl ? (
          <img src={logoUrl} alt="Logo AVEN" className="w-full h-full object-cover" />
        ) : (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_2px_10px_rgba(212,175,122,0.4)]">
            <defs>
              <linearGradient id="avenGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5E1B5" />
                <stop offset="50%" stopColor="#C8A46E" />
                <stop offset="100%" stopColor="#8F6B36" />
              </linearGradient>
              <linearGradient id="avenGoldDark" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7C5B2B" />
                <stop offset="100%" stopColor="#E6C891" />
              </linearGradient>
            </defs>
            <polygon points="50,10 14,85 28,85 50,38 72,85 86,85" fill="url(#avenGold)" />
            <polygon points="50,38 35,70 46,70 50,60 54,70 65,70" fill="url(#avenGoldDark)" />
            <polygon points="24,62 50,88 76,62 68,62 50,79 32,62" fill="url(#avenGold)" opacity="0.92" />
          </svg>
        )}
      </div>
      <div className="flex flex-col">
        <span className="font-serif tracking-[0.26em] text-[#F5EFE6] font-semibold text-lg leading-tight">
          AVEN
        </span>
        {showSlogan && (
          <span className="text-[10px] italic text-[#C8A46E] tracking-wide font-serif mt-0.5">
            Make every detail count
          </span>
        )}
      </div>
    </div>
  );
};

const ProductVisual = ({ product, category, image, className = 'w-10 h-10', rounded = 'rounded-xl' }) => {
  const imgSrc = image || product?.image;
  const cat = category || product?.category || 'Sacs';

  if (imgSrc) {
    return (
      <div className={`${className} ${rounded} overflow-hidden border border-[#E6DDD0] bg-[#FAF7F2] shrink-0 relative`}>
        <img
          src={imgSrc}
          alt={product?.name || cat}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
    );
  }

  const bgMap = {
    Sacs: 'bg-[#F5ECE0] text-[#9E7740]',
    Vêtements: 'bg-[#ECEAE6] text-[#2C2926]',
    Chaussures: 'bg-[#F2EFE9] text-[#6E5D4F]',
    Accessoires: 'bg-[#EFE9E1] text-[#8A683C]',
    'Beauté & Soins': 'bg-[#F6ECE8] text-[#A36A58]',
  };
  const style = bgMap[cat] || 'bg-[#F3EDE4] text-[#9E7740]';

  return (
    <div className={`${className} ${style} ${rounded} flex items-center justify-center shrink-0 border border-[#E6DDD0]`}>
      {cat === 'Sacs' && (
        <svg viewBox="0 0 24 24" className="w-1/2 h-1/2" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M6 8h12l1 12H5L6 8z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <circle cx="12" cy="13" r="1" fill="currentColor" />
        </svg>
      )}
      {cat === 'Vêtements' && (
        <svg viewBox="0 0 24 24" className="w-1/2 h-1/2" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M9 3l3 2 3-2 4 3-2 4-2-1v11H9V9l-2 1-2-4 4-3z" />
        </svg>
      )}
      {cat === 'Chaussures' && (
        <svg viewBox="0 0 24 24" className="w-1/2 h-1/2" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M3 16h18v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2z" />
          <path d="M4 16l2-6 4 2 4-4 5 5 2 3" />
        </svg>
      )}
      {cat === 'Accessoires' && (
        <svg viewBox="0 0 24 24" className="w-1/2 h-1/2" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="7" cy="13" r="3.5" />
          <circle cx="17" cy="13" r="3.5" />
          <path d="M10.5 13h3M3.5 13L5 7M20.5 13L19 7" />
        </svg>
      )}
      {cat === 'Beauté & Soins' && (
        <svg viewBox="0 0 24 24" className="w-1/2 h-1/2" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="8" y="8" width="8" height="12" rx="2" />
          <path d="M10 8V5h4v3M9 4h6" />
        </svg>
      )}
      {!['Sacs', 'Vêtements', 'Chaussures', 'Accessoires', 'Beauté & Soins'].includes(cat) && (
        <Package className="w-1/2 h-1/2" />
      )}
    </div>
  );
};

// ============================================================================
// GRAPHIQUES SVG PROPRES
// ============================================================================
const DonutChart = ({ items, centerTitle, centerSub }) => {
  const total = items.reduce((acc, i) => acc + i.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          {total === 0 ? (
            <circle cx="75" cy="75" r={radius} fill="transparent" stroke="#EFE9E0" strokeWidth="18" />
          ) : (
            items.map((item, idx) => {
              const percent = item.value / total;
              const strokeDasharray = `${percent * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativePercent * circumference;
              cumulativePercent += percent;
              return (
                <circle
                  key={idx}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="transparent"
                  stroke={item.color}
                  strokeWidth="18"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              );
            })
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-xs font-bold text-[#1C1A17] leading-tight">{centerTitle}</span>
          <span className="text-[10px] text-[#7D756B] mt-0.5">{centerSub}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {items.map((item, idx) => {
          const pct = total === 0 ? 0 : Math.round((item.value / total) * 100);
          return (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-[#4A453E] truncate font-medium">{item.label}</span>
              </div>
              <span className="font-semibold text-[#1C1A17]">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MultiLineChart = ({ labels, series }) => {
  const width = 560;
  const height = 200;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const allValues = series.flatMap((s) => s.data);
  const rawMax = Math.max(...allValues, 0);
  const maxVal = rawMax === 0 ? 100000 : rawMax * 1.15;

  const getCoords = (data) =>
    data.map((val, idx) => {
      const x = padL + (idx / Math.max(labels.length - 1, 1)) * chartW;
      const y = padT + chartH - (val / maxVal) * chartH;
      return { x, y, val };
    });

  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    return pts.reduce((acc, pt, i, a) => {
      if (i === 0) return `M ${pt.x},${pt.y}`;
      const prev = a[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
    }, '');
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 min-w-[320px]">
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`gradLine-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.2" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
            </linearGradient>
          ))}
        </defs>

        {yTicks.map((tick, idx) => {
          const y = padT + chartH - (tick / maxVal) * chartH;
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#EFE9E0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="text-[10px] fill-[#8E857B]">
                {tick >= 1000 ? `${Math.round(tick / 1000)}k` : tick}
              </text>
            </g>
          );
        })}

        {labels.map((lbl, idx) => {
          const x = padL + (idx / Math.max(labels.length - 1, 1)) * chartW;
          return (
            <text key={idx} x={x} y={height - 8} textAnchor="middle" className="text-[10px] fill-[#8E857B]">
              {lbl}
            </text>
          );
        })}

        {series.map((s, sIdx) => {
          const pts = getCoords(s.data);
          const pathD = buildSmoothPath(pts);
          const areaD = `${pathD} L ${pts[pts.length - 1].x},${padT + chartH} L ${pts[0].x},${padT + chartH} Z`;
          return (
            <g key={sIdx}>
              {s.fill && <path d={areaD} fill={`url(#gradLine-${sIdx})`} />}
              <path d={pathD} fill="none" stroke={s.color} strokeWidth="2.3" strokeLinecap="round" />
              {pts.map((pt, pIdx) => (
                <circle key={pIdx} cx={pt.x} cy={pt.y} r="3.2" fill="#FFFFFF" stroke={s.color} strokeWidth="2" />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// ÉCRAN DE CONNEXION SÉCURISÉ (EMAIL + CODE PIN)
// ============================================================================
const LockScreen = ({ authConfig, companyName, adminName, onUnlock, onOpenFirebaseModal, cloudActive }) => {
  const [email, setEmail] = useState(authConfig?.email || 'avenbusiness@gmail.com');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const expectedEmail = (authConfig?.email || 'avenbusiness@gmail.com').trim().toLowerCase();
    const expectedPin = String(authConfig?.pin || '2026');
    if (email.trim().toLowerCase() === expectedEmail && pin === expectedPin) {
      setError('');
      onUnlock();
    } else {
      setError('Adresse e-mail ou code PIN incorrect.');
    }
  };

  const handleFillDemo = () => {
    setEmail(authConfig?.email || 'avenbusiness@gmail.com');
    setPin(String(authConfig?.pin || '2026'));
    setError('');
  };

  return (
    <div
      className="min-h-screen bg-[#11100F] text-white flex flex-col items-center justify-center p-4"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 20%, rgba(200, 164, 110, 0.22) 0%, transparent 60%)',
      }}
    >
      <div className="w-full max-w-md bg-[#191816] border border-[#C8A46E]/30 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <AvenLogo size="lg" />
          <div className="pt-1">
            <h1 className="text-xl font-bold text-white">Connexion Sécurisée</h1>
            <p className="text-xs text-[#A89F94] mt-1">
              Espace de <span className="text-[#D4AF7A] font-semibold">{companyName}</span> • Dirigé par{' '}
              <span className="text-white font-semibold">{adminName}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#CFC8BE] mb-1.5">Adresse e-mail *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="avenbusiness@gmail.com"
              className="w-full bg-[#11100F] border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-[#6E675F] focus:outline-none focus:border-[#C8A46E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#CFC8BE]">Code PIN d'accès *</label>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[11px] text-[#D4AF7A] hover:underline font-medium"
              >
                Remplir démo
              </button>
            </div>
            <div className="relative">
              <Key className="w-4 h-4 text-[#C8A46E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full bg-[#11100F] border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm tracking-widest text-white placeholder-[#6E675F] focus:outline-none focus:border-[#C8A46E]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#C84B31]/20 border border-[#C84B31]/40 text-xs text-[#F5A898] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C8A46E] to-[#B08A52] text-[#141311] font-bold text-sm hover:opacity-95 transition flex items-center justify-center gap-2 shadow-lg"
          >
            <Lock className="w-4 h-4" /> Se connecter
          </button>
        </form>

        <div className="pt-3 border-t border-white/10 flex flex-col items-center gap-2 text-center">
          <p className="text-[11px] text-[#8E857B]">
            Identifiants : <span className="text-[#D4AF7A] font-mono">{authConfig?.email || 'avenbusiness@gmail.com'}</span> /{' '}
            <span className="text-[#D4AF7A] font-mono font-bold">{authConfig?.pin || '2026'}</span>
          </p>
          <button
            type="button"
            onClick={onOpenFirebaseModal}
            className="text-[11px] text-[#D4AF7A] hover:underline flex items-center gap-1.5"
          >
            <Cloud className="w-3.5 h-3.5" />
            {cloudActive ? 'Synchro Cloud active • Configurer Firebase' : 'Activer la synchro Cloud (Téléphone & PC)'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// APPLICATION PRINCIPALE AVEN BUSINESS
// ============================================================================
export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DATA);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...INITIAL_DATA,
          ...parsed,
          adminProfile: { ...INITIAL_DATA.adminProfile, ...(parsed.adminProfile || {}) },
          company: { ...INITIAL_DATA.company, ...(parsed.company || {}) },
          auth: { ...INITIAL_DATA.auth, ...(parsed.auth || {}) },
        };
      }
    } catch (e) {
      console.error('Erreur lecture stockage local:', e);
    }
    return INITIAL_DATA;
  });

  // État synchronisation Cloud Firebase Firestore
  const [fbConfig, setFbConfig] = useState(() => parseFirebaseConfig());
  const [cloudStatus, setCloudStatus] = useState('local'); // 'local' | 'connecting' | 'synced' | 'error'
  const [cloudErrorMsg, setCloudErrorMsg] = useState('');
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);

  const cloudRefs = useRef({ db: null, docRef: null, isRemoteUpdate: false });

  // Sauvegarde locale automatique + synchronisation Firestore si configuré
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(data));
    } catch (e) {
      console.error('Erreur sauvegarde localStorage:', e);
    }

    if (cloudRefs.current.docRef && !cloudRefs.current.isRemoteUpdate) {
      setDoc(cloudRefs.current.docRef, { payload: data, updatedAt: new Date().toISOString() }, { merge: true }).catch(
        (err) => {
          console.error('Erreur écriture Firestore:', err);
        }
      );
    }
    cloudRefs.current.isRemoteUpdate = false;
  }, [data]);

  // Connexion temps réel Firestore lorsque fbConfig est présent
  useEffect(() => {
    if (!fbConfig || !fbConfig.apiKey || !fbConfig.projectId) {
      setCloudStatus('local');
      cloudRefs.current.db = null;
      cloudRefs.current.docRef = null;
      return;
    }

    let unsubscribeSnapshot = null;
    let unsubscribeAuth = null;
    let cancelled = false;

    const initCloud = async () => {
      setCloudStatus('connecting');
      setCloudErrorMsg('');
      try {
        const appName = `aven_app_${fbConfig.projectId}`;
        const existingApp = getApps().find((a) => a.name === appName);
        const fbApp = existingApp || initializeApp(fbConfig, appName);
        const auth = getAuth(fbApp);
        const db = getFirestore(fbApp);
        const appId = getAppId();
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'aven_business_state', 'main');

        cloudRefs.current.db = db;
        cloudRefs.current.docRef = docRef;

        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }

        unsubscribeAuth = onAuthStateChanged(auth, (user) => {
          if (cancelled) return;
          if (!user) return;

          unsubscribeSnapshot = onSnapshot(
            docRef,
            (snap) => {
              if (cancelled) return;
              setCloudStatus('synced');
              if (snap.exists()) {
                const remotePayload = snap.data()?.payload;
                if (remotePayload && typeof remotePayload === 'object') {
                  cloudRefs.current.isRemoteUpdate = true;
                  setData((prev) => ({
                    ...INITIAL_DATA,
                    ...remotePayload,
                    adminProfile: { ...INITIAL_DATA.adminProfile, ...(remotePayload.adminProfile || {}) },
                    company: { ...INITIAL_DATA.company, ...(remotePayload.company || {}) },
                    auth: { ...INITIAL_DATA.auth, ...(remotePayload.auth || {}) },
                  }));
                }
              } else {
                // Initialiser le document cloud avec les données courantes
                setDoc(docRef, { payload: data, updatedAt: new Date().toISOString() }, { merge: true }).catch(() => {});
              }
            },
            (err) => {
              if (cancelled) return;
              console.error('Erreur listener Firestore:', err);
              setCloudStatus('error');
              setCloudErrorMsg(err.message || 'Impossible de lire Firestore');
            }
          );
        });
      } catch (err) {
        if (cancelled) return;
        console.error('Erreur initialisation Firebase:', err);
        setCloudStatus('error');
        setCloudErrorMsg(err.message || 'Configuration Firebase invalide');
      }
    };

    initCloud();

    return () => {
      cancelled = true;
      if (unsubscribeSnapshot) unsubscribeSnapshot();
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, [fbConfig]);

  // Authentification locale (Écran de verrouillage E-mail + PIN)
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && data.auth?.autoLockOnLeave) {
        setIsUnlocked(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [data.auth?.autoLockOnLeave]);

  // Navigation & UI
  const [activeTab, setActiveTab] = useState('accueil');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  // Sous-vues & Modales
  const [saleSubView, setSaleSubView] = useState('list');
  const [selectedSaleId, setSelectedSaleId] = useState(null);
  const [paymentModalSale, setPaymentModalSale] = useState(null);
  const [receiptModalSale, setReceiptModalSale] = useState(null);
  const [prefillSaleClient, setPrefillSaleClient] = useState(null);

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);

  const [productSubView, setProductSubView] = useState('list');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [stockEntryModalOpen, setStockEntryModalOpen] = useState(false);

  const [clientSubView, setClientSubView] = useState('list');
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [newClientModalOpen, setNewClientModalOpen] = useState(false);

  const [newSupplierModalOpen, setNewSupplierModalOpen] = useState(false);
  const [newCampaignModalOpen, setNewCampaignModalOpen] = useState(false);
  const [newTransactionModalOpen, setNewTransactionModalOpen] = useState(false);
  const [newDeliveryModalOpen, setNewDeliveryModalOpen] = useState(false);

  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    return hour >= 18 || hour < 5 ? 'Bonsoir Tricia' : 'Bonjour Tricia';
  }, []);

  const stats = useMemo(() => {
    const totalSalesRevenue = (data.sales || []).reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const totalSalesCollected = (data.sales || []).reduce((sum, s) => sum + (Number(s.paid) || 0), 0);
    const totalReceivables = (data.sales || []).reduce(
      (sum, s) => sum + Math.max(0, (Number(s.total) || 0) - (Number(s.paid) || 0)),
      0
    );

    const encaissements = (data.transactions || [])
      .filter((t) => t.type === 'Encaissement')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const depenses = (data.transactions || [])
      .filter((t) => t.type === 'Dépense')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const soldeDisponible = Math.max(0, encaissements - depenses);

    const totalStockItems = (data.products || []).reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const stockValue = (data.products || []).reduce(
      (sum, p) => sum + (Number(p.stock) || 0) * (Number(p.buyPrice) || 0),
      0
    );
    const lowStockProducts = (data.products || []).filter(
      (p) => (Number(p.stock) || 0) <= (Number(p.alertThreshold) || 0)
    );

    const activeClients = (data.clients || []).filter((c) => c.status === 'Actif').length;
    const pendingClients = (data.clients || []).filter((c) => c.status === 'En attente').length;

    const unreadMessages = (data.conversations || []).reduce((sum, c) => sum + (Number(c.unread) || 0), 0);
    const activeDeliveries = (data.deliveries || []).filter((d) => d.status !== 'Livré').length;
    const cashWithCouriers = (data.deliveries || [])
      .filter((d) => !d.collectedByCourier)
      .reduce((sum, d) => sum + (Number(d.amountToCollect) || 0), 0);

    const adSpent = (data.campaigns || []).reduce((sum, c) => sum + (Number(c.spent) || 0), 0);
    const adLeads = (data.campaigns || []).reduce((sum, c) => sum + (Number(c.leads) || 0), 0);
    const adRevenue = (data.campaigns || []).reduce((sum, c) => sum + (Number(c.revenue) || 0), 0);
    const roi = adSpent > 0 ? (adRevenue / adSpent).toFixed(1).replace('.', ',') : '0,0';

    return {
      totalSalesRevenue,
      totalSalesCollected,
      totalReceivables,
      encaissements,
      depenses,
      soldeDisponible,
      totalStockItems,
      stockValue,
      lowStockProducts,
      activeClients,
      pendingClients,
      unreadMessages,
      activeDeliveries,
      cashWithCouriers,
      adSpent,
      adLeads,
      adRevenue,
      roi,
    };
  }, [data]);

  // ============================================================================
  // ACTIONS MÉTIER
  // ============================================================================
  const handleStartFromZero = () => {
    setData((prev) => createEmptyBusinessState(prev));
    setResetConfirmOpen(false);
    setSaleSubView('list');
    setProductSubView('list');
    setClientSubView('list');
    notify('Application remise à zéro ! Vous pouvez démarrer avec vos vrais chiffres.');
  };

  const handleRestoreDemoData = () => {
    setData((prev) => ({
      ...INITIAL_DATA,
      auth: prev.auth,
    }));
    notify('Données de démonstration restaurées.');
  };

  const handleCreateSale = (salePayload) => {
    const nextNum = String((data.sales?.length || 0) + 1).padStart(3, '0');
    const newId = `V-${nextNum}`;
    const status =
      salePayload.paid >= salePayload.total ? 'Payé' : salePayload.paid > 0 ? 'Partiel' : 'En attente';

    const newSale = {
      id: newId,
      clientId: salePayload.clientId,
      clientName: salePayload.clientName,
      clientPhone: salePayload.clientPhone,
      date: TODAY_STR,
      time: '15:30',
      items: salePayload.items,
      discount: salePayload.discount || 0,
      deliveryFee: salePayload.deliveryFee || 0,
      total: salePayload.total,
      paid: salePayload.paid,
      status,
      paymentMethod: salePayload.paid > 0 ? salePayload.paymentMethod : '—',
      payments:
        salePayload.paid > 0
          ? [{ date: `${TODAY_STR} 15:30`, amount: salePayload.paid, method: salePayload.paymentMethod, note: 'Paiement initial' }]
          : [],
    };

    const updatedProducts = (data.products || []).map((prod) => {
      const soldItem = salePayload.items.find((i) => i.productId === prod.id);
      if (!soldItem) return prod;
      return { ...prod, stock: Math.max(0, (Number(prod.stock) || 0) - (Number(soldItem.qty) || 0)) };
    });

    const updatedClients = (data.clients || []).map((c) =>
      c.id === salePayload.clientId
        ? { ...c, totalSpent: (Number(c.totalSpent) || 0) + Number(salePayload.total), lastOrder: TODAY_STR }
        : c
    );

    const updatedTransactions =
      salePayload.paid > 0
        ? [
            {
              id: `TR-${Date.now()}`,
              date: `${TODAY_STR} 15:30`,
              type: 'Encaissement',
              description: `Vente #${newId} (${salePayload.clientName})`,
              category: 'Ventes',
              amount: salePayload.paid,
            },
            ...(data.transactions || []),
          ]
        : data.transactions || [];

    const updatedDeliveries = salePayload.createDelivery
      ? [
          {
            id: `LIV-${String((data.deliveries?.length || 0) + 1).padStart(3, '0')}`,
            saleId: newId,
            clientName: salePayload.clientName,
            clientPhone: salePayload.clientPhone,
            address: salePayload.deliveryAddress || 'Kinshasa',
            courierName: salePayload.courierName || 'À assigner',
            courierPhone: '',
            deliveryFee: salePayload.deliveryFee || 0,
            amountToCollect: Math.max(0, salePayload.total - salePayload.paid),
            collectedByCourier: salePayload.paid >= salePayload.total,
            status: 'En préparation',
            date: TODAY_STR,
            itemsSummary: salePayload.items.map((i) => `${i.name} (x${i.qty})`).join(', '),
          },
          ...(data.deliveries || []),
        ]
      : data.deliveries || [];

    setData((prev) => ({
      ...prev,
      sales: [newSale, ...(prev.sales || [])],
      products: updatedProducts,
      clients: updatedClients,
      transactions: updatedTransactions,
      deliveries: updatedDeliveries,
    }));

    setPrefillSaleClient(null);
    setSaleSubView('list');
    setReceiptModalSale(newSale);
    notify(`Vente ${newId} enregistrée et stock mis à jour !`);
  };

  const handleRecordPayment = (saleId, amount, method, note) => {
    const payAmount = Number(amount);
    if (!payAmount || payAmount <= 0) return;

    let targetSale = null;
    const updatedSales = (data.sales || []).map((s) => {
      if (s.id !== saleId) return s;
      const newPaid = Math.min(s.total, s.paid + payAmount);
      const newStatus = newPaid >= s.total ? 'Payé' : 'Partiel';
      targetSale = {
        ...s,
        paid: newPaid,
        status: newStatus,
        paymentMethod: method,
        payments: [
          ...(s.payments || []),
          { date: `${TODAY_STR} 16:00`, amount: payAmount, method, note: note || 'Règlement solde' },
        ],
      };
      return targetSale;
    });

    const updatedTransactions = [
      {
        id: `TR-${Date.now()}`,
        date: `${TODAY_STR} 16:00`,
        type: 'Encaissement',
        description: `Règlement ${saleId} (${targetSale?.clientName || 'Client'})`,
        category: 'Ventes',
        amount: payAmount,
      },
      ...(data.transactions || []),
    ];

    setData((prev) => ({
      ...prev,
      sales: updatedSales,
      transactions: updatedTransactions,
    }));

    setPaymentModalSale(null);
    notify(`Paiement de ${formatFC(payAmount)} enregistré !`);
  };

  const handleSaveProduct = (prodPayload, editId = null) => {
    if (editId) {
      setData((prev) => ({
        ...prev,
        products: (prev.products || []).map((p) => (p.id === editId ? { ...p, ...prodPayload } : p)),
      }));
      notify(`Produit "${prodPayload.name}" mis à jour.`);
    } else {
      const newProd = {
        id: `prod-${Date.now()}`,
        ...prodPayload,
        addedAt: TODAY_STR,
      };
      setData((prev) => ({
        ...prev,
        products: [newProd, ...(prev.products || [])],
      }));
      notify(`Produit "${newProd.name}" ajouté avec sa photo.`);
    }
    setProductSubView('list');
  };

  const handleStockEntry = (productId, qtyAdded, unitCost) => {
    const qty = Number(qtyAdded);
    const cost = Number(unitCost);
    if (!qty || qty <= 0) return;

    let prodName = '';
    const updatedProducts = (data.products || []).map((p) => {
      if (p.id !== productId) return p;
      prodName = p.name;
      return { ...p, stock: (Number(p.stock) || 0) + qty, buyPrice: cost || p.buyPrice };
    });

    const totalCost = qty * (cost || 0);
    const updatedTransactions =
      totalCost > 0
        ? [
            {
              id: `TR-${Date.now()}`,
              date: `${TODAY_STR} 11:00`,
              type: 'Dépense',
              description: `Réapprovisionnement ${prodName} (+${qty})`,
              category: 'Achats marchandises',
              amount: totalCost,
            },
            ...(data.transactions || []),
          ]
        : data.transactions || [];

    setData((prev) => ({
      ...prev,
      products: updatedProducts,
      transactions: updatedTransactions,
    }));
    setStockEntryModalOpen(false);
    notify(`+${qty} unités ajoutées au stock (${prodName}).`);
  };

  const handleAdvanceOrderStep = (orderId) => {
    const statusSteps = { 1: 'En cours', 2: 'En cours', 3: 'Réceptionnée', 4: 'Livrée' };
    let targetOrder = null;
    let reachedReception = false;

    const updatedOrders = (data.orders || []).map((o) => {
      if (o.id !== orderId) return o;
      const nextStep = Math.min(4, (o.step || 1) + 1);
      if (nextStep === 3 && o.type === 'Fournisseur') reachedReception = true;
      targetOrder = { ...o, step: nextStep, status: statusSteps[nextStep] };
      return targetOrder;
    });

    let updatedProducts = data.products || [];
    if (reachedReception && targetOrder) {
      updatedProducts = updatedProducts.map((p) => {
        const match = (targetOrder.items || []).find((it) => it.productId === p.id || it.name === p.name);
        if (!match) return p;
        return { ...p, stock: (Number(p.stock) || 0) + (Number(match.qty) || 0) };
      });
    }

    setData((prev) => ({
      ...prev,
      orders: updatedOrders,
      products: updatedProducts,
    }));
    notify(reachedReception ? 'Commande réceptionnée et stock mis à jour !' : 'Statut de la commande mis à jour.');
  };

  // ============================================================================
  // SI VERROUILLÉ -> ÉCRAN DE CONNEXION
  // ============================================================================
  if (!isUnlocked) {
    return (
      <>
        <LockScreen
          authConfig={data.auth}
          companyName={data.company.name}
          adminName={data.adminProfile?.fullName || data.ownerName}
          onUnlock={() => setIsUnlocked(true)}
          onOpenFirebaseModal={() => setFirebaseModalOpen(true)}
          cloudActive={cloudStatus === 'synced'}
        />
        {firebaseModalOpen && (
          <FirebaseConfigModal
            currentConfig={fbConfig}
            cloudStatus={cloudStatus}
            cloudErrorMsg={cloudErrorMsg}
            onClose={() => setFirebaseModalOpen(false)}
            onSaveConfig={(newCfg) => {
              if (newCfg) {
                localStorage.setItem(STORAGE_KEY_FB_CONFIG, JSON.stringify(newCfg));
                setFbConfig(newCfg);
                notify('Configuration Firebase enregistrée. Synchronisation en cours...');
              } else {
                localStorage.removeItem(STORAGE_KEY_FB_CONFIG);
                setFbConfig(null);
                notify('Mode local activé.');
              }
              setFirebaseModalOpen(false);
            }}
          />
        )}
      </>
    );
  }

  // ============================================================================
  // MENU LATÉRAL (INCLUANT À PROPOS / PRÉSENTATION)
  // ============================================================================
  const navItems = [
    { id: 'accueil', label: 'Accueil', icon: Home },
    { id: 'apropos', label: 'À propos & Admin', icon: Briefcase },
    { id: 'messagerie', label: 'Messagerie & Réseaux', icon: MessageCircle, badge: stats.unreadMessages },
    { id: 'ventes', label: 'Ventes', icon: ShoppingBag },
    { id: 'livraisons', label: 'Livraisons', icon: Bike, badge: stats.activeDeliveries },
    { id: 'commandes', label: 'Commandes', icon: ClipboardList },
    { id: 'produits', label: 'Produits / Stock', icon: Package },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'fournisseurs', label: 'Fournisseurs', icon: Truck },
    { id: 'marketing', label: 'Marketing & Publicité', icon: Megaphone },
    { id: 'depenses', label: 'Dépenses', icon: Receipt },
    { id: 'finances', label: 'Finances', icon: CircleDollarSign },
    { id: 'rapports', label: 'Rapports', icon: BarChart3 },
    { id: 'parametres', label: 'Paramètres', icon: Settings },
  ];

  const handleNavClick = (id) => {
    setActiveTab(id);
    setSaleSubView('list');
    setProductSubView('list');
    setClientSubView('list');
    setMobileMenuOpen(false);
  };

  const isBusinessEmpty =
    (data.sales?.length || 0) === 0 &&
    (data.products?.length || 0) === 0 &&
    (data.transactions?.length || 0) === 0;

  // ============================================================================
  // 1. ACCUEIL
  // ============================================================================
  const renderAccueil = () => {
    const rate = data.company.exchangeRate || 2850;
    const showUsd = data.company.showUsdEquivalent;
    const displayAdmin = data.adminProfile?.fullName || data.ownerName || 'Tricia Vuadi';

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#EAE3D9] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECE0] text-[#8A6633] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> {data.company.name} • {TODAY_STR}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1A17] tracking-tight pt-1">
              {greetingText}
            </h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">
              {isBusinessEmpty
                ? 'Votre espace est prêt et à zéro. Ajoutez vos articles avec photos ou enregistrez votre première vente.'
                : `${stats.unreadMessages} message(s) non lu(s), ${stats.activeDeliveries} livraison(s) en cours et ${stats.lowStockProducts.length} alerte(s) de stock.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('apropos')}
              className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E2D6C3] text-[#1C1A17] text-xs sm:text-sm font-semibold hover:bg-[#F3ECE0] transition flex items-center gap-2"
            >
              <UserCheck className="w-4 h-4 text-[#9A743E]" /> Présentation & Admin
            </button>
            <button
              onClick={() => {
                setActiveTab('produits');
                setProductSubView('new');
              }}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-[#1C1A17] text-xs sm:text-sm font-semibold hover:bg-[#FAF7F2] transition flex items-center gap-2"
            >
              <Camera className="w-4 h-4 text-[#9A743E]" /> + Produit & Photo
            </button>
            <button
              onClick={() => {
                setActiveTab('ventes');
                setSaleSubView('new');
              }}
              className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-semibold hover:bg-[#2C2A27] transition flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle vente
            </button>
            {!isBusinessEmpty && (
              <button
                onClick={() => setResetConfirmOpen(true)}
                className="px-3.5 py-2.5 rounded-xl bg-[#FDECEB] text-[#C84B31] text-xs font-semibold hover:bg-[#FADBD8] transition flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Démarrer à zéro
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            icon={TrendingUp}
            label="Chiffre d'affaires"
            value={formatFC(stats.totalSalesRevenue)}
            subValue={showUsd ? `≈ ${formatUSD(stats.totalSalesRevenue, rate)}` : null}
            trend={stats.totalSalesRevenue === 0 ? 'Aucune vente enregistrée' : `${data.sales.length} vente(s)`}
            positive={stats.totalSalesRevenue > 0}
            neutral={stats.totalSalesRevenue === 0}
          />
          <KpiCard
            icon={CircleDollarSign}
            label="Solde disponible"
            value={formatFC(stats.soldeDisponible)}
            subValue={showUsd ? `≈ ${formatUSD(stats.soldeDisponible, rate)}` : null}
            trend="Trésorerie nette"
            positive={stats.soldeDisponible > 0}
            neutral={stats.soldeDisponible === 0}
          />
          <KpiCard
            icon={Package}
            label="Valeur du stock"
            value={formatFC(stats.stockValue)}
            subValue={showUsd ? `≈ ${formatUSD(stats.stockValue, rate)}` : null}
            trend={`${stats.totalStockItems} article(s) en stock`}
            neutral
          />
          <KpiCard
            icon={Bike}
            label="Livraisons & Créances"
            value={formatFC(stats.totalReceivables)}
            subValue={showUsd ? `≈ ${formatUSD(stats.totalReceivables, rate)}` : null}
            trend={`${stats.activeDeliveries} livraison(s) en cours`}
            positive={false}
            neutral={stats.totalReceivables === 0}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-[#EAE3D9]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#1C1A17]">Évolution financière</h2>
                <p className="text-xs text-[#7D756B]">Encaissements et dépenses</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-[#2E8555] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#2E8555]" /> Encaissements
                </span>
                <span className="flex items-center gap-1.5 text-[#D48A3B] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#D48A3B]" /> Dépenses
                </span>
              </div>
            </div>
            <MultiLineChart
              labels={['J-6', 'J-5', 'J-4', 'J-3', 'Hier', "Aujourd'hui"]}
              series={[
                {
                  name: 'Encaissements',
                  color: '#2E8555',
                  fill: true,
                  data: stats.encaissements === 0 ? [0, 0, 0, 0, 0, 0] : [0, 0, 0, 40000, 125000, stats.encaissements],
                },
                {
                  name: 'Dépenses',
                  color: '#D48A3B',
                  fill: false,
                  data: stats.depenses === 0 ? [0, 0, 0, 0, 0, 0] : [0, 0, 0, 35000, 35000, stats.depenses],
                },
              ]}
            />
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#EAE3D9] flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1C1A17]">Stock par catégorie</h2>
              <p className="text-xs text-[#7D756B] mb-4">Répartition de vos articles</p>
              <DonutChart
                centerTitle={`${stats.totalStockItems}`}
                centerSub="Articles"
                items={(data.categories || []).slice(0, 5).map((cat) => ({
                  label: cat.name,
                  value: (data.products || [])
                    .filter((p) => p.category === cat.name)
                    .reduce((acc, p) => acc + (Number(p.stock) || 0), 0),
                  color: cat.color,
                }))}
              />
            </div>

            <div className="mt-5 p-3.5 rounded-xl bg-[#161513] text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#D4AF7A] font-semibold flex items-center gap-1">
                  <Cloud className="w-3.5 h-3.5" /> Synchronisation Multi-Appareils
                </p>
                <p className="text-xs text-[#E5DFD7] mt-1">
                  {cloudStatus === 'synced'
                    ? 'Connecté au Cloud : vos données suivent votre téléphone et ordinateur.'
                    : 'Mode local actif. Connectez Firebase pour synchroniser tous vos appareils.'}
                </p>
              </div>
              <button
                onClick={() => setFirebaseModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-[#C8A46E] text-[#161513] text-xs font-semibold shrink-0 hover:bg-[#D8B682]"
              >
                Cloud
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const displayAdminName = data.adminProfile?.fullName || data.ownerName || 'Tricia Vuadi';

  // ============================================================================
  // RENDU PRINCIPAL DE L'APPLICATION AVEN BUSINESS
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#F6F2EB] text-[#1C1A17] flex font-sans">
      {/* Overlay mobile */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      {/* Barre latérale */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-[#141311] text-[#E5DFD7] flex flex-col justify-between transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between">
            <AvenLogo size="md" logoUrl={data.company.logo} />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#A89F94] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#C8A46E] to-[#A6824B] text-[#141311] shadow-sm'
                      : 'text-[#BDB5AA] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-[#141311] text-[#D4AF7A]' : 'bg-[#C8A46E]/20 text-[#D4AF7A]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Profil Administratrice en bas de sidebar */}
        <div className="p-4 border-t border-white/10 space-y-2.5 bg-[#100F0E]">
          <div
            onClick={() => handleNavClick('apropos')}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer transition"
          >
            {data.adminProfile?.photo ? (
              <img
                src={data.adminProfile.photo}
                alt={displayAdminName}
                className="w-9 h-9 rounded-full object-cover border border-[#C8A46E]"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#C8A46E] text-[#141311] font-bold text-xs flex items-center justify-center shrink-0">
                {getInitials(displayAdminName)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{displayAdminName}</p>
              <p className="text-[10px] text-[#C8A46E] truncate">Administratrice</p>
            </div>
          </div>

          <button
            onClick={() => setIsUnlocked(false)}
            className="w-full py-2 rounded-xl bg-white/5 hover:bg-[#C84B31]/20 text-[#CFC8BE] hover:text-[#F5A898] text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Verrouiller la session
          </button>
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* En-tête */}
        <header className="sticky top-0 z-20 bg-[#F6F2EB]/90 backdrop-blur-md border-b border-[#EAE3D9] px-4 sm:px-7 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white border border-[#EAE3D9] text-[#1C1A17]"
              aria-label="Menu"
            >
              <Layers className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-[#9A9084] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Rechercher un produit, un client, une vente..."
                className="w-full bg-white border border-[#EAE3D9] rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#C8A46E]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#EAE3D9] text-xs">
              <DollarSign className="w-3.5 h-3.5 text-[#9A743E]" />
              <span className="text-[#7D756B]">1 $ =</span>
              <input
                type="number"
                value={data.company.exchangeRate || 2850}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    company: { ...prev.company, exchangeRate: Number(e.target.value) || 2850 },
                  }))
                }
                className="w-14 font-bold text-[#1C1A17] bg-transparent focus:outline-none text-right"
              />
              <span className="font-semibold text-[#1C1A17]">FC</span>
            </div>

            <button
              onClick={() => setFirebaseModalOpen(true)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                cloudStatus === 'synced'
                  ? 'bg-[#E6F5ED] border-[#B7E1C8] text-[#237A4B]'
                  : 'bg-white border-[#EAE3D9] text-[#5C5142] hover:bg-[#FAF7F2]'
              }`}
            >
              {cloudStatus === 'synced' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{cloudStatus === 'synced' ? 'Cloud actif' : 'Mode local'}</span>
            </button>

            <div
              onClick={() => handleNavClick('apropos')}
              className="flex items-center gap-2 pl-2 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#181715] text-[#D4AF7A] font-bold text-xs flex items-center justify-center">
                {getInitials(displayAdminName)}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#1C1A17] leading-tight">{displayAdminName}</p>
                <p className="text-[10px] text-[#7D756B]">{data.company.name}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Zone principale d'affichage des rubriques */}
        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto">
          {activeTab === 'accueil' && renderAccueil()}

          {activeTab === 'apropos' && (
            <AboutAdminView
              company={data.company}
              adminProfile={data.adminProfile}
              onSave={(updatedComp, updatedAdmin) => {
                setData((prev) => ({
                  ...prev,
                  ownerName: updatedAdmin.fullName || 'Tricia Vuadi',
                  company: updatedComp,
                  adminProfile: updatedAdmin,
                }));
                notify('Présentation de l’entreprise et de l’administratrice mise à jour.');
              }}
            />
          )}

          {activeTab === 'messagerie' && (
            <UnifiedMessagingView
              conversations={data.conversations || []}
              products={data.products || []}
              onSendMessage={(convId, text) => {
                setData((prev) => ({
                  ...prev,
                  conversations: (prev.conversations || []).map((c) =>
                    c.id === convId
                      ? {
                          ...c,
                          lastTime: "À l'instant",
                          messages: [
                            ...(c.messages || []),
                            { id: `m-${Date.now()}`, sender: 'me', text, time: "À l'instant" },
                          ],
                        }
                      : c
                  ),
                }));
              }}
              onMarkRead={(convId) => {
                setData((prev) => ({
                  ...prev,
                  conversations: (prev.conversations || []).map((c) =>
                    c.id === convId ? { ...c, unread: 0 } : c
                  ),
                }));
              }}
              onConvertToSale={(conv) => {
                setPrefillSaleClient({ name: conv.clientName, phone: conv.phone });
                setActiveTab('ventes');
                setSaleSubView('new');
              }}
              onAddSimulationMessage={(channel, name, phone, text) => {
                const newConv = {
                  id: `conv-${Date.now()}`,
                  clientName: name,
                  phone,
                  channel,
                  unread: 1,
                  status: 'Nouveau',
                  lastTime: "À l'instant",
                  messages: [{ id: `m-${Date.now()}`, sender: 'client', text, time: "À l'instant" }],
                };
                setData((prev) => ({
                  ...prev,
                  conversations: [newConv, ...(prev.conversations || [])],
                }));
                notify(`Nouveau message ${channel} ajouté.`);
              }}
            />
          )}

          {activeTab === 'ventes' && saleSubView === 'list' && (
            <SalesListView
              sales={data.sales || []}
              stats={stats}
              onNewSale={() => setSaleSubView('new')}
              onSelectSale={(id) => {
                setSelectedSaleId(id);
                setSaleSubView('detail');
              }}
              onOpenReceipt={(sale) => setReceiptModalSale(sale)}
            />
          )}

          {activeTab === 'ventes' && saleSubView === 'new' && (
            <NewSaleView
              data={data}
              prefillClient={prefillSaleClient}
              onCancel={() => {
                setPrefillSaleClient(null);
                setSaleSubView('list');
              }}
              onSave={handleCreateSale}
            />
          )}

          {activeTab === 'ventes' && saleSubView === 'detail' && (
            <SaleDetailView
              sale={(data.sales || []).find((s) => s.id === selectedSaleId) || data.sales?.[0]}
              onBack={() => setSaleSubView('list')}
              onOpenPayment={() =>
                setPaymentModalSale((data.sales || []).find((s) => s.id === selectedSaleId))
              }
              onOpenReceipt={() =>
                setReceiptModalSale((data.sales || []).find((s) => s.id === selectedSaleId))
              }
            />
          )}

          {activeTab === 'livraisons' && (
            <DeliveriesView
              deliveries={data.deliveries || []}
              stats={stats}
              onOpenNewDelivery={() => setNewDeliveryModalOpen(true)}
              onUpdateStatus={(delId, newStatus) => {
                setData((prev) => ({
                  ...prev,
                  deliveries: (prev.deliveries || []).map((d) =>
                    d.id === delId ? { ...d, status: newStatus } : d
                  ),
                }));
                notify(`Statut livraison mis à jour : ${newStatus}`);
              }}
              onConfirmCashCollected={(delId) => {
                let collectedAmt = 0;
                let clientName = '';
                setData((prev) => ({
                  ...prev,
                  deliveries: (prev.deliveries || []).map((d) => {
                    if (d.id !== delId) return d;
                    collectedAmt = Number(d.amountToCollect) || 0;
                    clientName = d.clientName;
                    return { ...d, collectedByCourier: true, status: 'Livré' };
                  }),
                  transactions:
                    collectedAmt > 0
                      ? [
                          {
                            id: `TR-${Date.now()}`,
                            date: `${TODAY_STR} 17:00`,
                            type: 'Encaissement',
                            description: `Encaissement livraison ${delId} (${clientName})`,
                            category: 'Ventes',
                            amount: collectedAmt,
                          },
                          ...(prev.transactions || []),
                        ]
                      : prev.transactions || [],
                }));
                notify('Encaissement coursier confirmé !');
              }}
            />
          )}

          {activeTab === 'commandes' && (
            <OrdersView
              orders={data.orders || []}
              selectedOrderId={selectedOrderId}
              onSelectOrder={setSelectedOrderId}
              onAdvanceStep={handleAdvanceOrderStep}
              onOpenNewOrder={() => setNewOrderModalOpen(true)}
            />
          )}

          {activeTab === 'produits' && productSubView === 'list' && (
            <ProductsStockView
              products={data.products || []}
              categories={data.categories || []}
              stats={stats}
              exchangeRate={data.company.exchangeRate || 2850}
              onNewProduct={() => {
                setSelectedProductId(null);
                setProductSubView('new');
              }}
              onOpenStockEntry={() => setStockEntryModalOpen(true)}
              onSelectProduct={(id) => {
                setSelectedProductId(id);
                setProductSubView('detail');
              }}
              onEditProduct={(id) => {
                setSelectedProductId(id);
                setProductSubView('edit');
              }}
            />
          )}

          {activeTab === 'produits' && (productSubView === 'new' || productSubView === 'edit') && (
            <ProductFormView
              categories={data.categories || []}
              suppliers={data.suppliers || []}
              initialProduct={
                productSubView === 'edit'
                  ? (data.products || []).find((p) => p.id === selectedProductId)
                  : null
              }
              onCancel={() => setProductSubView('list')}
              onSave={(payload) =>
                handleSaveProduct(payload, productSubView === 'edit' ? selectedProductId : null)
              }
            />
          )}

          {activeTab === 'produits' && productSubView === 'detail' && (
            <ProductDetailView
              product={(data.products || []).find((p) => p.id === selectedProductId) || data.products?.[0]}
              exchangeRate={data.company.exchangeRate || 2850}
              onBack={() => setProductSubView('list')}
              onEdit={() => setProductSubView('edit')}
              onOpenStockEntry={() => setStockEntryModalOpen(true)}
            />
          )}

          {activeTab === 'clients' && clientSubView === 'list' && (
            <ClientsListView
              clients={data.clients || []}
              onOpenNewClient={() => setNewClientModalOpen(true)}
              onSelectClient={(id) => {
                setSelectedClientId(id);
                setClientSubView('detail');
              }}
            />
          )}

          {activeTab === 'clients' && clientSubView === 'detail' && (
            <ClientDetailView
              client={(data.clients || []).find((c) => c.id === selectedClientId) || data.clients?.[0]}
              clientSales={(data.sales || []).filter((s) => s.clientId === selectedClientId)}
              onBack={() => setClientSubView('list')}
            />
          )}

          {activeTab === 'fournisseurs' && (
            <SuppliersView
              suppliers={data.suppliers || []}
              onOpenNewSupplier={() => setNewSupplierModalOpen(true)}
            />
          )}

          {activeTab === 'marketing' && (
            <MarketingView
              campaigns={data.campaigns || []}
              stats={stats}
              onOpenNewCampaign={() => setNewCampaignModalOpen(true)}
            />
          )}

          {activeTab === 'depenses' && (
            <ExpensesView
              transactions={data.transactions || []}
              onOpenNewExpense={() => setNewTransactionModalOpen(true)}
            />
          )}

          {activeTab === 'finances' && (
            <FinancesView
              transactions={data.transactions || []}
              stats={stats}
              monthlyGoal={data.company.monthlyGoal || 2000000}
              onOpenNewTransaction={() => setNewTransactionModalOpen(true)}
            />
          )}

          {activeTab === 'rapports' && (
            <ReportsView
              data={data}
              stats={stats}
              onImportData={(imported) => {
                setData((prev) => ({
                  ...INITIAL_DATA,
                  ...imported,
                  adminProfile: { ...INITIAL_DATA.adminProfile, ...(imported.adminProfile || {}) },
                  company: { ...INITIAL_DATA.company, ...(imported.company || {}) },
                  auth: prev.auth,
                }));
                notify('Sauvegarde JSON importée avec succès !');
              }}
            />
          )}

          {activeTab === 'parametres' && (
            <SettingsView
              data={data}
              cloudStatus={cloudStatus}
              onOpenFirebaseModal={() => setFirebaseModalOpen(true)}
              onUpdateCompany={(updatedComp, newOwner) => {
                setData((prev) => ({
                  ...prev,
                  ownerName: newOwner || 'Tricia Vuadi',
                  company: updatedComp,
                  adminProfile: {
                    ...(prev.adminProfile || INITIAL_DATA.adminProfile),
                    fullName: newOwner || 'Tricia Vuadi',
                  },
                }));
                notify('Paramètres de l’entreprise enregistrés.');
              }}
              onUpdateAuth={(updatedAuth) => {
                setData((prev) => ({ ...prev, auth: updatedAuth }));
                notify('Code PIN et paramètres de sécurité mis à jour.');
              }}
              onAddCategory={(catName) => {
                if (!catName.trim()) return;
                setData((prev) => ({
                  ...prev,
                  categories: [
                    ...(prev.categories || []),
                    { id: `cat-${Date.now()}`, name: catName.trim(), color: '#C8A46E' },
                  ],
                }));
                notify(`Catégorie "${catName.trim()}" ajoutée.`);
              }}
              onOpenResetModal={() => setResetConfirmOpen(true)}
              onRestoreDemo={handleRestoreDemoData}
            />
          )}
        </main>
      </div>

      {/* Modales globales */}
      {paymentModalSale && (
        <PaymentModal
          sale={paymentModalSale}
          onClose={() => setPaymentModalSale(null)}
          onSave={handleRecordPayment}
        />
      )}

      {receiptModalSale && (
        <ReceiptModal
          sale={receiptModalSale}
          company={data.company}
          onClose={() => setReceiptModalSale(null)}
          onCopyText={() => notify('Reçu copié dans le presse-papiers !')}
        />
      )}

      {stockEntryModalOpen && (
        <StockEntryModal
          products={data.products || []}
          defaultProductId={selectedProductId}
          onClose={() => setStockEntryModalOpen(false)}
          onSave={handleStockEntry}
        />
      )}

      {newClientModalOpen && (
        <NewClientModal
          onClose={() => setNewClientModalOpen(false)}
          onSave={(cli) => {
            setData((prev) => ({
              ...prev,
              clients: [
                { id: `cli-${Date.now()}`, ...cli, totalSpent: 0, lastOrder: TODAY_STR, joinedAt: TODAY_STR },
                ...(prev.clients || []),
              ],
            }));
            setNewClientModalOpen(false);
            notify(`Client "${cli.name}" ajouté.`);
          }}
        />
      )}

      {newOrderModalOpen && (
        <NewOrderModal
          suppliers={data.suppliers || []}
          clients={data.clients || []}
          products={data.products || []}
          onClose={() => setNewOrderModalOpen(false)}
          onSave={(ord) => {
            const nextId = `CMD-2026-${String((data.orders?.length || 0) + 13).padStart(4, '0')}`;
            setData((prev) => ({
              ...prev,
              orders: [{ id: nextId, date: `${TODAY_STR} 14:00`, status: 'En cours', step: 1, ...ord }, ...(prev.orders || [])],
            }));
            setNewOrderModalOpen(false);
            notify(`Commande ${nextId} créée.`);
          }}
        />
      )}

      {newTransactionModalOpen && (
        <NewTransactionModal
          onClose={() => setNewTransactionModalOpen(false)}
          onSave={(tr) => {
            setData((prev) => ({
              ...prev,
              transactions: [{ id: `TR-${Date.now()}`, date: `${TODAY_STR} 15:00`, ...tr }, ...(prev.transactions || [])],
            }));
            setNewTransactionModalOpen(false);
            notify('Transaction enregistrée.');
          }}
        />
      )}

      {newSupplierModalOpen && (
        <NewSupplierModal
          onClose={() => setNewSupplierModalOpen(false)}
          onSave={(sup) => {
            setData((prev) => ({
              ...prev,
              suppliers: [{ id: `sup-${Date.now()}`, ...sup, totalOrders: 0, totalAmount: 0, status: 'Actif' }, ...(prev.suppliers || [])],
            }));
            setNewSupplierModalOpen(false);
            notify(`Fournisseur "${sup.name}" ajouté.`);
          }}
        />
      )}

      {newCampaignModalOpen && (
        <NewCampaignModal
          categories={data.categories || []}
          onClose={() => setNewCampaignModalOpen(false)}
          onSave={(camp) => {
            setData((prev) => ({
              ...prev,
              campaigns: [{ id: `camp-${Date.now()}`, ...camp, status: 'Active' }, ...(prev.campaigns || [])],
            }));
            setNewCampaignModalOpen(false);
            notify('Campagne marketing créée.');
          }}
        />
      )}

      {newDeliveryModalOpen && (
        <NewDeliveryModal
          onClose={() => setNewDeliveryModalOpen(false)}
          onSave={(del) => {
            const nextId = `LIV-${String((data.deliveries?.length || 0) + 1).padStart(3, '0')}`;
            setData((prev) => ({
              ...prev,
              deliveries: [
                {
                  id: nextId,
                  saleId: '—',
                  courierPhone: '',
                  collectedByCourier: Number(del.amountToCollect) === 0,
                  status: 'En préparation',
                  date: TODAY_STR,
                  ...del,
                },
                ...(prev.deliveries || []),
              ],
            }));
            setNewDeliveryModalOpen(false);
            notify(`Livraison ${nextId} planifiée.`);
          }}
        />
      )}

      {resetConfirmOpen && (
        <ModalWrapper
          title="Démarrer à zéro"
          subtitle="Voulez-vous effacer toutes les ventes, produits, clients et transactions d’exemple ?"
          onClose={() => setResetConfirmOpen(false)}
        >
          <div className="space-y-4 text-xs">
            <p className="text-[#5C5142] leading-relaxed">
              Vos paramètres d’entreprise, votre profil administratrice (<strong>{displayAdminName}</strong>) et votre code PIN seront conservés.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setResetConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#EAE3D9]"
              >
                Annuler
              </button>
              <button
                onClick={handleStartFromZero}
                className="px-4 py-2 rounded-xl bg-[#C84B31] text-white font-semibold"
              >
                Oui, tout remettre à zéro
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {firebaseModalOpen && (
        <FirebaseConfigModal
          currentConfig={fbConfig}
          cloudStatus={cloudStatus}
          cloudErrorMsg={cloudErrorMsg}
          onClose={() => setFirebaseModalOpen(false)}
          onSaveConfig={(newCfg) => {
            if (newCfg) {
              localStorage.setItem(STORAGE_KEY_FB_CONFIG, JSON.stringify(newCfg));
              setFbConfig(newCfg);
              notify('Configuration Firebase enregistrée. Synchronisation en cours...');
            } else {
              localStorage.removeItem(STORAGE_KEY_FB_CONFIG);
              setFbConfig(null);
              notify('Mode local activé.');
            }
            setFirebaseModalOpen(false);
          }}
        />
      )}

      {/* Notification Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#181715] text-white border border-[#C8A46E]/40 px-4 py-3 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2.5">
          <Check className="w-4 h-4 text-[#D4AF7A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// VUE À PROPOS : PRÉSENTATION ENTREPRISE & ADMINISTRATRICE (TRICIA VUADI)
// ============================================================================
const AboutAdminView = ({ company, adminProfile, onSave }) => {
  const [compForm, setCompForm] = useState(company);
  const [adminForm, setAdminForm] = useState({
    ...(adminProfile || INITIAL_DATA.adminProfile),
    fullName: adminProfile?.fullName || 'Tricia Vuadi',
  });
  const [editing, setEditing] = useState(false);
  const photoInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const handlePhotoUpload = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await compressImageToBase64(file, 360);
      if (target === 'admin') {
        setAdminForm((prev) => ({ ...prev, photo: base64 }));
      } else {
        setCompForm((prev) => ({ ...prev, logo: base64 }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(compForm, adminForm);
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EFE6D8] border border-[#E2D3BC] flex items-center justify-center text-[#9A743E]">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1C1A17]">À propos & Administratrice</h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">
              Présentation officielle de l’entreprise et de sa direction.
            </p>
          </div>
        </div>

        <button
          onClick={() => setEditing(!editing)}
          className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-semibold hover:bg-[#2C2A27] transition flex items-center gap-2 w-fit"
        >
          <Edit2 className="w-4 h-4 text-[#D4AF7A]" />
          {editing ? 'Annuler la modification' : 'Modifier la présentation'}
        </button>
      </div>

      {!editing ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Carte Administratrice */}
          <div className="bg-white rounded-3xl border border-[#EAE3D9] p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-col items-center text-center">
                {adminForm.photo ? (
                  <img
                    src={adminForm.photo}
                    alt={adminForm.fullName}
                    className="w-24 h-24 rounded-full object-cover border-4 border-[#F5ECE0] shadow-sm"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-[#181715] text-[#D4AF7A] font-serif font-bold text-2xl flex items-center justify-center border-4 border-[#F5ECE0]">
                    {getInitials(adminForm.fullName)}
                  </div>
                )}

                <span className="mt-3 px-3 py-1 rounded-full bg-[#F5ECE0] text-[#8A6633] text-[11px] font-semibold">
                  Direction Générale
                </span>
                <h2 className="text-xl font-bold text-[#1C1A17] mt-2">{adminForm.fullName}</h2>
                <p className="text-xs font-semibold text-[#9A743E]">{adminForm.role}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0] space-y-2 text-xs text-[#4A453E] leading-relaxed">
                <p className="font-bold text-[#1C1A17]">Biographie & Rôle</p>
                <p>{adminForm.bio}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#161513] text-white space-y-1.5 text-xs">
                <p className="text-[#D4AF7A] font-semibold">Vision de l'administratrice</p>
                <p className="text-[#E5DFD7] italic leading-relaxed">“{adminForm.vision}”</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFE9E0] space-y-2 text-xs text-[#6E665D]">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#9A743E]" /> {adminForm.phone}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#9A743E]" /> {adminForm.email}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#9A743E]" /> {adminForm.city}
              </p>
            </div>
          </div>

          {/* Présentation de l'entreprise */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#EAE3D9] p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFE9E0]">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#181715] flex items-center justify-center overflow-hidden shrink-0">
                  {compForm.logo ? (
                    <img src={compForm.logo} alt={compForm.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-serif text-[#D4AF7A] font-bold text-lg tracking-widest">AV</span>
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-[#1C1A17]">{compForm.name}</h2>
                  <p className="text-xs italic font-serif text-[#9A743E]">“{compForm.slogan}”</p>
                  <p className="text-xs text-[#7D756B] mt-0.5">{compForm.sector}</p>
                </div>
              </div>
              <StatusBadge status="Actif" />
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-[#4A453E] leading-relaxed">
              <div>
                <h3 className="text-sm font-bold text-[#1C1A17] mb-1.5 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#9A743E]" /> Présentation de l'entreprise
                </h3>
                <p className="bg-[#FAF7F2] p-4 rounded-2xl border border-[#EFE9E0]">{compForm.description}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#1C1A17] mb-1.5 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#9A743E]" /> Notre mission & engagement client
                </h3>
                <p className="bg-[#FAF7F2] p-4 rounded-2xl border border-[#EFE9E0]">{compForm.mission}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0] space-y-1">
                <p className="text-[#8C8378] font-semibold">Adresse & Localisation</p>
                <p className="font-bold text-[#1C1A17]">{compForm.address}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0] space-y-1">
                <p className="text-[#8C8378] font-semibold">Contact & Identifiant</p>
                <p className="font-bold text-[#1C1A17]">{compForm.phone} • {compForm.email}</p>
                <p className="text-[11px] text-[#7D756B]">RCCM : {compForm.rccm}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Édition Administratrice */}
          <div className="bg-white rounded-3xl border border-[#EAE3D9] p-6 space-y-4 text-xs">
            <h2 className="text-base font-bold text-[#1C1A17]">Profil de l'administratrice</h2>

            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0]">
              {adminForm.photo ? (
                <img src={adminForm.photo} alt="Admin" className="w-16 h-16 rounded-full object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#181715] text-[#D4AF7A] font-bold flex items-center justify-center">
                  {getInitials(adminForm.fullName)}
                </div>
              )}
              <div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload(e, 'admin')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#181715] text-white font-semibold"
                >
                  Choisir une photo de profil
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Nom complet de l'administratrice *</label>
              <input
                type="text"
                required
                value={adminForm.fullName}
                onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Titre / Fonction</label>
              <input
                type="text"
                value={adminForm.role}
                onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Présentation personnelle / Parcours</label>
              <textarea
                rows="3"
                value={adminForm.bio}
                onChange={(e) => setAdminForm({ ...adminForm, bio: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Citation / Vision</label>
              <input
                type="text"
                value={adminForm.vision}
                onChange={(e) => setAdminForm({ ...adminForm, vision: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Édition Entreprise */}
          <div className="bg-white rounded-3xl border border-[#EAE3D9] p-6 space-y-4 text-xs">
            <h2 className="text-base font-bold text-[#1C1A17]">Présentation de l'entreprise</h2>

            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0]">
              {compForm.logo ? (
                <img src={compForm.logo} alt="Logo" className="w-16 h-16 rounded-xl object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-[#181715] text-[#D4AF7A] font-bold flex items-center justify-center">
                  AV
                </div>
              )}
              <div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload(e, 'logo')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#181715] text-white font-semibold"
                >
                  Importer un logo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Nom de l'entreprise *</label>
                <input
                  type="text"
                  required
                  value={compForm.name}
                  onChange={(e) => setCompForm({ ...compForm, name: e.target.value })}
                  className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Slogan</label>
                <input
                  type="text"
                  value={compForm.slogan}
                  onChange={(e) => setCompForm({ ...compForm, slogan: e.target.value })}
                  className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Description de l'entreprise</label>
              <textarea
                rows="3"
                value={compForm.description}
                onChange={(e) => setCompForm({ ...compForm, description: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Mission & Engagement</label>
              <textarea
                rows="2"
                value={compForm.mission}
                onChange={(e) => setCompForm({ ...compForm, mission: e.target.value })}
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2.5 rounded-xl border border-[#EAE3D9] font-medium"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#181715] text-white font-semibold"
              >
                Enregistrer la présentation
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

// ============================================================================
// MODALE CONFIGURATION FIREBASE (SYNCHRONISATION TÉLÉPHONE & ORDINATEUR)
// ============================================================================
const FirebaseConfigModal = ({ currentConfig, cloudStatus, cloudErrorMsg, onClose, onSaveConfig }) => {
  const [apiKey, setApiKey] = useState(currentConfig?.apiKey || '');
  const [authDomain, setAuthDomain] = useState(currentConfig?.authDomain || '');
  const [projectId, setProjectId] = useState(currentConfig?.projectId || '');
  const [storageBucket, setStorageBucket] = useState(currentConfig?.storageBucket || '');
  const [appId, setAppId] = useState(currentConfig?.appId || '');
  const [pasteJson, setPasteJson] = useState('');
  const [parseError, setParseError] = useState('');

  const handleParseJson = () => {
    setParseError('');
    try {
      const cleaned = pasteJson
        .replace(/const\s+firebaseConfig\s*=\s*/i, '')
        .replace(/;\s*$/, '')
        .trim();
      const obj = JSON.parse(cleaned);
      if (!obj.apiKey || !obj.projectId) {
        setParseError('Le JSON doit contenir au minimum "apiKey" et "projectId".');
        return;
      }
      setApiKey(obj.apiKey || '');
      setAuthDomain(obj.authDomain || `${obj.projectId}.firebaseapp.com`);
      setProjectId(obj.projectId || '');
      setStorageBucket(obj.storageBucket || `${obj.projectId}.appspot.com`);
      setAppId(obj.appId || '');
    } catch (e) {
      setParseError('Format JSON non reconnu. Vérifiez les guillemets autour des clés et valeurs.');
    }
  };

  return (
    <ModalWrapper
      title="Synchronisation Cloud (Téléphone & PC)"
      subtitle="Connectez Firebase Firestore pour retrouver vos données sur n'importe quel appareil."
      onClose={onClose}
    >
      <div className="space-y-3.5 text-xs max-h-[75vh] overflow-y-auto pr-1">
        <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-[#5C5142] leading-relaxed">
          <strong>Statut actuel :</strong>{' '}
          {cloudStatus === 'synced'
            ? 'Connecté et synchronisé en temps réel.'
            : cloudStatus === 'connecting'
            ? 'Connexion en cours...'
            : cloudStatus === 'error'
            ? `Erreur (${cloudErrorMsg})`
            : 'Mode local (uniquement sur cet appareil).'}
        </div>

        <div className="space-y-2">
          <label className="block font-semibold text-[#4A453E]">Coller directement le bloc JSON Firebase (optionnel)</label>
          <textarea
            rows="3"
            value={pasteJson}
            onChange={(e) => setPasteJson(e.target.value)}
            placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'
            className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl p-2.5 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={handleParseJson}
            className="px-3 py-1.5 rounded-lg bg-[#EFE6D8] text-[#8A6633] font-semibold"
          >
            Remplir les champs depuis le JSON
          </button>
          {parseError && <p className="text-[#C84B31] font-medium">{parseError}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">API Key *</label>
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Project ID *</label>
            <input
              type="text"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              placeholder="aven-business"
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Auth Domain</label>
            <input
              type="text"
              value={authDomain}
              onChange={(e) => setAuthDomain(e.target.value)}
              placeholder="projet.firebaseapp.com"
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">App ID</label>
            <input
              type="text"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              placeholder="1:123456:web:..."
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-[#EFE9E0]">
          {currentConfig && (
            <button
              type="button"
              onClick={() => onSaveConfig(null)}
              className="px-3.5 py-2 rounded-xl bg-[#FDECEB] text-[#C84B31] font-semibold"
            >
              Déconnecter Cloud
            </button>
          )}
          <div className="flex gap-2 ml-auto">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">
              Fermer
            </button>
            <button
              type="button"
              disabled={!apiKey.trim() || !projectId.trim()}
              onClick={() =>
                onSaveConfig({
                  apiKey: apiKey.trim(),
                  projectId: projectId.trim(),
                  authDomain: authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
                  storageBucket: storageBucket.trim() || `${projectId.trim()}.appspot.com`,
                  appId: appId.trim(),
                })
              }
              className="px-4 py-2 rounded-xl bg-[#181715] text-white font-semibold disabled:opacity-40"
            >
              Activer la synchro Cloud
            </button>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
};

// ============================================================================
// MESSAGERIE UNIFIÉE, LIVRAISONS, PRODUITS/STOCK, VENTES, AUTRES VUES
// ============================================================================
const UnifiedMessagingView = ({
  conversations,
  products,
  onSendMessage,
  onMarkRead,
  onConvertToSale,
  onAddSimulationMessage,
}) => {
  const [channelFilter, setChannelFilter] = useState('Tous');
  const [selectedConvId, setSelectedConvId] = useState(conversations[0]?.id || null);
  const [draft, setDraft] = useState('');
  const [simModalOpen, setSimModalOpen] = useState(false);

  const channels = [
    { id: 'Tous', label: 'Tous', color: 'bg-[#181715] text-white' },
    { id: 'WhatsApp', label: 'WhatsApp', color: 'bg-[#25D366] text-white' },
    { id: 'Facebook', label: 'Facebook', color: 'bg-[#1877F2] text-white' },
    { id: 'Instagram', label: 'Instagram', color: 'bg-[#E1306C] text-white' },
    { id: 'TikTok', label: 'TikTok', color: 'bg-[#111111] text-white' },
  ];

  const filtered = conversations.filter((c) => channelFilter === 'Tous' || c.channel === channelFilter);
  const activeConv = conversations.find((c) => c.id === selectedConvId) || filtered[0];

  const quickReplies = [
    'Bonjour ! Merci de nous avoir contactés sur AVEN Business.',
    'Oui, cet article est disponible en stock ! Souhaitez-vous une livraison ?',
    'Nous acceptons Mobile Money, Espèces et paiement à la livraison.',
  ];

  const channelBadgeStyle = (ch) => {
    if (ch === 'WhatsApp') return 'bg-[#E6F8EC] text-[#1E8E4A]';
    if (ch === 'Facebook') return 'bg-[#E8F1FE] text-[#1877F2]';
    if (ch === 'Instagram') return 'bg-[#FCEAF1] text-[#C13584]';
    return 'bg-[#EFECE6] text-[#181715]';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EFE6D8] border border-[#E2D3BC] flex items-center justify-center text-[#9A743E]">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1C1A17]">Messagerie & Réseaux</h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">
              WhatsApp, Facebook, Instagram et TikTok centralisés avec conversion en vente.
            </p>
          </div>
        </div>

        <button
          onClick={() => setSimModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-medium hover:bg-[#2C2A27] transition flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouveau message / Prospect
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {channels.map((ch) => (
          <button
            key={ch.id}
            onClick={() => setChannelFilter(ch.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition border ${
              channelFilter === ch.id
                ? `${ch.color} border-transparent shadow-xs`
                : 'bg-white border-[#EAE3D9] text-[#4A453E] hover:bg-[#FAF7F2]'
            }`}
          >
            {ch.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[500px]">
        <div className="bg-white rounded-2xl border border-[#EAE3D9] p-3 space-y-2 overflow-y-auto max-h-[580px]">
          {filtered.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <MessageCircle className="w-8 h-8 text-[#9A743E] mx-auto" />
              <p className="text-xs font-bold text-[#1C1A17]">Aucune discussion</p>
            </div>
          ) : (
            filtered.map((conv) => {
              const isSelected = activeConv?.id === conv.id;
              const lastMsg = conv.messages?.[conv.messages.length - 1];
              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    setSelectedConvId(conv.id);
                    onMarkRead(conv.id);
                  }}
                  className={`p-3.5 rounded-xl cursor-pointer transition border ${
                    isSelected ? 'bg-[#F8F2E8] border-[#C8A46E]' : 'bg-white border-transparent hover:bg-[#FAF7F2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#6E5636] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(conv.clientName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1C1A17] truncate">{conv.clientName}</p>
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold mt-0.5 ${channelBadgeStyle(conv.channel)}`}>
                          {conv.channel}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-[#8C8378]">{conv.lastTime}</p>
                      {conv.unread > 0 && (
                        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#25D366] text-white text-[10px] font-bold mt-1">
                          {conv.unread}
                        </span>
                      )}
                    </div>
                  </div>
                  {lastMsg && <p className="text-xs text-[#6E665D] truncate mt-2">{lastMsg.text}</p>}
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAE3D9] flex flex-col justify-between overflow-hidden">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#7D756B]">
              <MessageCircle className="w-10 h-10 text-[#C8A46E] mb-2" />
              <p className="text-sm font-semibold text-[#1C1A17]">Sélectionnez une conversation</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-[#EFE9E0] flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#181715] text-[#D4AF7A] font-bold text-xs flex items-center justify-center">
                    {getInitials(activeConv.clientName)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#1C1A17]">{activeConv.clientName}</h3>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${channelBadgeStyle(activeConv.channel)}`}>
                        {activeConv.channel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7D756B]">{activeConv.phone}</p>
                  </div>
                </div>

                <button
                  onClick={() => onConvertToSale(activeConv)}
                  className="px-3.5 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold hover:bg-[#2C2A27] transition flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#D4AF7A]" /> Convertir en vente →
                </button>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[320px] bg-[#FDFBF8]">
                {(activeConv.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col max-w-[80%] ${
                      m.sender === 'me' ? 'ml-auto items-end' : 'mr-auto items-start'
                    }`}
                  >
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        m.sender === 'me'
                          ? 'bg-[#181715] text-white rounded-br-xs'
                          : 'bg-[#F2ECE2] text-[#1C1A17] rounded-bl-xs'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] text-[#9A9084] mt-1 px-1">{m.time}</span>
                  </div>
                ))}
              </div>

              <div className="p-3.5 border-t border-[#EFE9E0] bg-white space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {quickReplies.map((qr, i) => (
                    <button
                      key={i}
                      onClick={() => setDraft(qr)}
                      className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] text-[11px] text-[#5C5142] hover:border-[#C8A46E] whitespace-nowrap shrink-0"
                    >
                      ⚡ Réponse rapide {i + 1}
                    </button>
                  ))}
                  {products.slice(0, 2).map((p) => (
                    <button
                      key={p.id}
                      onClick={() =>
                        setDraft(`📦 ${p.name} — Prix : ${formatFC(p.sellPrice)} (${p.stock > 0 ? 'En stock' : 'Rupture'}).`)
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#F5ECE0] text-[#8A6633] text-[11px] font-medium whitespace-nowrap shrink-0"
                    >
                      + {p.name}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!draft.trim()) return;
                    onSendMessage(activeConv.id, draft.trim());
                    setDraft('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Répondre sur ${activeConv.channel}...`}
                    className="flex-1 bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#C8A46E]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold hover:bg-[#2C2A27] flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4 text-[#D4AF7A]" /> Envoyer
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {simModalOpen && (
        <ModalWrapper
          title="Nouveau message / Prospect"
          subtitle="Enregistrez un message reçu depuis WhatsApp, Facebook, Instagram ou TikTok."
          onClose={() => setSimModalOpen(false)}
        >
          <NewMessageForm
            onClose={() => setSimModalOpen(false)}
            onSubmit={(ch, name, phone, txt) => {
              onAddSimulationMessage(ch, name, phone, txt);
              setSimModalOpen(false);
            }}
          />
        </ModalWrapper>
      )}
    </div>
  );
};

const NewMessageForm = ({ onClose, onSubmit }) => {
  const [channel, setChannel] = useState('WhatsApp');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+243 ');
  const [text, setText] = useState('');

  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-[#4A453E] mb-1">Réseau</label>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="WhatsApp">WhatsApp</option>
          <option value="Facebook">Facebook</option>
          <option value="Instagram">Instagram</option>
          <option value="TikTok">TikTok</option>
        </select>
      </div>
      <div>
        <label className="block font-semibold text-[#4A453E] mb-1">Nom du prospect *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex : Nadège M."
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block font-semibold text-[#4A453E] mb-1">Téléphone / Identifiant</label>
        <input
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block font-semibold text-[#4A453E] mb-1">Message reçu *</label>
        <textarea
          rows="2"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
        <button
          onClick={() => {
            if (!name.trim() || !text.trim()) return;
            onSubmit(channel, name.trim(), phone, text.trim());
          }}
          className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold"
        >
          Ajouter
        </button>
      </div>
    </div>
  );
};

const DeliveriesView = ({ deliveries, stats, onOpenNewDelivery, onUpdateStatus, onConfirmCashCollected }) => {
  const [statusFilter, setStatusFilter] = useState('Toutes');
  const filtered = deliveries.filter((d) => statusFilter === 'Toutes' || d.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EFE6D8] border border-[#E2D3BC] flex items-center justify-center text-[#9A743E]">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1C1A17]">Livraisons & Coursiers</h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">Suivi des colis et encaissements à la livraison.</p>
          </div>
        </div>

        <button
          onClick={onOpenNewDelivery}
          className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-medium hover:bg-[#2C2A27] transition flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Planifier une livraison
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard icon={Bike} label="Livraisons en cours" value={`${stats.activeDeliveries}`} trend="Colis actifs" neutral />
        <KpiCard
          icon={CheckCircle2}
          label="Colis livrés"
          value={`${deliveries.filter((d) => d.status === 'Livré').length}`}
          trend="Livraisons terminées"
          positive
        />
        <KpiCard
          icon={CircleDollarSign}
          label="Cash à récupérer"
          value={formatFC(stats.cashWithCouriers)}
          trend="Paiements à la livraison"
          positive={false}
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {['Toutes', 'En préparation', 'En route', 'Livré', 'Retour'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                statusFilter === st ? 'bg-[#181715] text-white' : 'bg-[#FAF7F2] text-[#6E665D]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#7D756B]">Aucune livraison dans cette catégorie.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE9E0] text-[#8C8378] uppercase">
                  <th className="py-3 px-3">N°</th>
                  <th className="py-3 px-3">Client & Adresse</th>
                  <th className="py-3 px-3">Coursier</th>
                  <th className="py-3 px-3">À encaisser</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE8]">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-3.5 px-3 font-bold text-[#1C1A17]">{d.id}</td>
                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-[#1C1A17]">{d.clientName}</p>
                      <p className="text-[11px] text-[#7D756B]">{d.address}</p>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-[#4A453E]">{d.courierName}</td>
                    <td className="py-3.5 px-3">
                      <span className="font-bold text-[#1C1A17]">{formatFC(d.amountToCollect)}</span>
                      {d.amountToCollect > 0 && (
                        <span
                          className={`block text-[10px] font-semibold ${
                            d.collectedByCourier ? 'text-[#237A4B]' : 'text-[#C87A28]'
                          }`}
                        >
                          {d.collectedByCourier ? '✓ Reversé' : 'En attente'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={d.status}
                        onChange={(e) => onUpdateStatus(d.id, e.target.value)}
                        className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-lg px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="En préparation">En préparation</option>
                        <option value="En route">En route</option>
                        <option value="Livré">Livré</option>
                        <option value="Retour">Retour</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {!d.collectedByCourier && d.amountToCollect > 0 && (
                        <button
                          onClick={() => onConfirmCashCollected(d.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#E6F5ED] text-[#237A4B] font-semibold"
                        >
                          Confirmer encaissement
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const ProductsStockView = ({
  products,
  categories,
  stats,
  exchangeRate,
  onNewProduct,
  onOpenStockEntry,
  onSelectProduct,
  onEditProduct,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [stockFilter, setStockFilter] = useState('Tous');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === 'Tous' || p.category === selectedCategory;
    const isLow = p.stock > 0 && p.stock <= p.alertThreshold;
    const isOut = p.stock === 0;
    const matchStock =
      stockFilter === 'Tous' ||
      (stockFilter === 'En stock' && p.stock > p.alertThreshold) ||
      (stockFilter === 'Stock faible' && isLow) ||
      (stockFilter === 'Rupture' && isOut);
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.ref.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStock && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EFE6D8] border border-[#E2D3BC] flex items-center justify-center text-[#9A743E]">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1C1A17]">Produits & Stock</h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">Ajoutez et visualisez les photos de chacun de vos articles.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onNewProduct}
            className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-medium hover:bg-[#2C2A27] transition flex items-center gap-2"
          >
            <Camera className="w-4 h-4 text-[#D4AF7A]" /> Ajouter un article + photo
          </button>
          {products.length > 0 && (
            <button
              onClick={onOpenStockEntry}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#EAE3D9] text-[#1C1A17] text-xs sm:text-sm font-medium hover:bg-[#FAF7F2] transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-[#9A743E]" /> Entrée de stock
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard icon={Package} label="Total des articles" value={`${products.length}`} trend="Références" neutral />
        <KpiCard icon={Layers} label="Unités en stock" value={`${stats.totalStockItems}`} trend="Quantité totale" neutral />
        <KpiCard icon={AlertTriangle} label="Stock faible" value={`${stats.lowStockProducts.length}`} trend="À réapprovisionner" positive={false} />
        <KpiCard
          icon={CircleDollarSign}
          label="Valeur du stock"
          value={formatFC(stats.stockValue)}
          subValue={`≈ ${formatUSD(stats.stockValue, exchangeRate)}`}
          trend="Coût d'achat"
          positive
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-[#EAE3D9] p-4 h-fit space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C8378] mb-2">Catégories</h3>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedCategory('Tous')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${
                  selectedCategory === 'Tous' ? 'bg-[#F5ECE0] text-[#8A6633] font-bold' : 'text-[#4A453E] hover:bg-[#FAF7F2]'
                }`}
              >
                <span>Tous</span>
                <span>{products.length}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${
                    selectedCategory === cat.name ? 'bg-[#F5ECE0] text-[#8A6633] font-bold' : 'text-[#4A453E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span>{products.filter((p) => p.category === cat.name).length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFE9E0]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C8378] mb-2">État du stock</h3>
            <div className="space-y-1 text-xs">
              {['Tous', 'En stock', 'Stock faible', 'Rupture'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStockFilter(st)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg ${
                    stockFilter === st ? 'bg-[#181715] text-white font-semibold' : 'text-[#4A453E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-[#EAE3D9] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#9A9084] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un article..."
                className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-xl border border-[#EAE3D9]">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  viewMode === 'grid' ? 'bg-[#181715] text-white' : 'text-[#6E665D]'
                }`}
              >
                Grille Photos
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  viewMode === 'list' ? 'bg-[#181715] text-white' : 'text-[#6E665D]'
                }`}
              >
                Liste
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#DFD5C5] p-12 text-center space-y-3">
              <Camera className="w-10 h-10 text-[#9A743E] mx-auto" />
              <h3 className="text-base font-bold text-[#1C1A17]">Aucun article</h3>
              <p className="text-xs text-[#7D756B]">Ajoutez vos articles avec leurs photos pour les gérer facilement.</p>
              <button onClick={onNewProduct} className="px-5 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold">
                + Ajouter un article
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((prod) => {
                const isLow = prod.stock <= prod.alertThreshold;
                return (
                  <div
                    key={prod.id}
                    className="bg-white rounded-2xl border border-[#EAE3D9] overflow-hidden hover:shadow-md transition group flex flex-col justify-between"
                  >
                    <div onClick={() => onSelectProduct(prod.id)} className="cursor-pointer">
                      <div className="h-44 bg-gradient-to-br from-[#F4EDE2] to-[#E8DEC9] relative flex items-center justify-center overflow-hidden">
                        {prod.image ? (
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <ProductVisual product={prod} className="w-20 h-20" />
                        )}
                        <div className="absolute top-3 right-3">
                          <StatusBadge status={prod.stock === 0 ? 'Rupture' : isLow ? 'Stock faible' : 'En stock'} />
                        </div>
                      </div>

                      <div className="p-4 space-y-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#1C1A17] truncate">{prod.name}</h3>
                          <p className="text-[11px] text-[#8C8378]">Réf : {prod.ref} • {prod.category}</p>
                        </div>
                        <div className="pt-2 space-y-1 text-xs">
                          <div className="flex justify-between text-[#7D756B]">
                            <span>Achat :</span>
                            <span className="font-medium text-[#4A453E]">{formatFC(prod.buyPrice)}</span>
                          </div>
                          <div className="flex justify-between text-[#7D756B]">
                            <span>Vente :</span>
                            <span className="font-bold text-[#1C1A17]">{formatFC(prod.sellPrice)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-[#FAF7F2] border-t border-[#EFE9E0] flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#4A453E]">Stock : {prod.stock}</span>
                      <button
                        onClick={() => onEditProduct(prod.id)}
                        className="text-[#9A743E] font-semibold hover:underline flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" /> Photo / Éditer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#EAE3D9] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFE9E0] text-[#8C8378] uppercase">
                    <th className="py-3 px-4">Photo & Article</th>
                    <th className="py-3 px-3">Catégorie</th>
                    <th className="py-3 px-3">Achat</th>
                    <th className="py-3 px-3">Vente</th>
                    <th className="py-3 px-3">Stock</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4EFE8]">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF7F2]">
                      <td onClick={() => onSelectProduct(p.id)} className="py-3 px-4 flex items-center gap-3 cursor-pointer">
                        <ProductVisual product={p} className="w-11 h-11" />
                        <div>
                          <p className="font-bold text-[#1C1A17]">{p.name}</p>
                          <p className="text-[11px] text-[#8C8378]">{p.ref}</p>
                        </div>
                      </td>
                      <td className="py-3 px-3">{p.category}</td>
                      <td className="py-3 px-3">{formatFC(p.buyPrice)}</td>
                      <td className="py-3 px-3 font-bold">{formatFC(p.sellPrice)}</td>
                      <td className="py-3 px-3 font-bold">{p.stock}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onEditProduct(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#EFE6D8] text-[#8A6633] font-semibold"
                        >
                          Modifier
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ProductFormView = ({ categories, suppliers, initialProduct, onCancel, onSave }) => {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(
    initialProduct || {
      name: '',
      ref: `ART-${Math.floor(100 + Math.random() * 900)}`,
      category: categories[0]?.name || 'Sacs',
      supplier: suppliers[0]?.name || 'Fournisseur principal',
      buyPrice: 0,
      sellPrice: 0,
      stock: 1,
      alertThreshold: 3,
      location: 'Boutique',
      image: '',
      description: '',
    }
  );
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64 = await compressImageToBase64(file, 450);
      setForm((prev) => ({ ...prev, image: base64 }));
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button onClick={onCancel} className="text-xs font-semibold text-[#7D756B] hover:text-[#1C1A17] flex items-center gap-1 mb-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Retour au catalogue
        </button>
        <h1 className="text-2xl font-bold text-[#1C1A17]">
          {initialProduct ? `Modifier : ${initialProduct.name}` : 'Ajouter un article'}
        </h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) return;
          onSave({
            ...form,
            buyPrice: Number(form.buyPrice),
            sellPrice: Number(form.sellPrice),
            stock: Number(form.stock),
            alertThreshold: Number(form.alertThreshold),
          });
        }}
        className="bg-white rounded-2xl border border-[#EAE3D9] p-6 space-y-5"
      >
        <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] flex flex-col sm:flex-row items-center gap-5">
          <div className="w-28 h-28 rounded-2xl bg-white border border-[#DFD5C5] overflow-hidden flex items-center justify-center shrink-0">
            {form.image ? (
              <img src={form.image} alt="Aperçu" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-2 text-[#9A9084]">
                <Camera className="w-7 h-7 mx-auto mb-1 text-[#C8A46E]" />
                <span className="text-[10px] block">Photo article</span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 text-center sm:text-left">
            <h3 className="text-sm font-bold text-[#1C1A17]">Photo de l'article</h3>
            <p className="text-xs text-[#7D756B]">Importez la photo de l'article depuis votre téléphone ou ordinateur.</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2"
              >
                <Upload className="w-3.5 h-3.5 text-[#D4AF7A]" />
                {uploading ? 'Chargement...' : 'Choisir une photo'}
              </button>
              {form.image && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, image: '' })}
                  className="px-3 py-2 rounded-xl bg-[#FDECEB] text-[#C84B31] text-xs font-semibold"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Nom de l'article *</label>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Référence *</label>
            <input
              required
              type="text"
              value={form.ref}
              onChange={(e) => setForm({ ...form, ref: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Catégorie</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Quantité en stock *</label>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Prix d'achat (FC)</label>
            <input
              type="number"
              min="0"
              value={form.buyPrice}
              onChange={(e) => setForm({ ...form, buyPrice: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A453E] mb-1">Prix de vente (FC) *</label>
            <input
              type="number"
              min="0"
              value={form.sellPrice}
              onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-xl border border-[#EAE3D9] text-xs font-medium">
            Annuler
          </button>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold">
            Enregistrer l'article
          </button>
        </div>
      </form>
    </div>
  );
};

const ProductDetailView = ({ product, exchangeRate, onBack, onEdit, onOpenStockEntry }) => {
  const margin =
    product.sellPrice > 0 ? (((product.sellPrice - product.buyPrice) / product.sellPrice) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="text-xs font-semibold text-[#7D756B] hover:text-[#1C1A17] flex items-center gap-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Retour au stock
      </button>

      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-64 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0] overflow-hidden flex items-center justify-center">
          {product.image ? (
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <ProductVisual product={product} className="w-28 h-28" />
          )}
        </div>

        <div className="md:col-span-2 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#1C1A17]">{product.name}</h1>
              <p className="text-xs text-[#7D756B] mt-1">Réf : {product.ref} • Stock : {product.stock}</p>
            </div>
            <StatusBadge status={product.stock <= product.alertThreshold ? 'Stock faible' : 'En stock'} />
          </div>

          <div className="grid grid-cols-3 gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE9E0]">
            <div>
              <p className="text-xs text-[#7D756B]">Prix d'achat</p>
              <p className="text-base font-bold text-[#1C1A17] mt-0.5">{formatFC(product.buyPrice)}</p>
            </div>
            <div>
              <p className="text-xs text-[#7D756B]">Prix de vente</p>
              <p className="text-base font-bold text-[#1C1A17] mt-0.5">{formatFC(product.sellPrice)}</p>
              <p className="text-[11px] text-[#7D756B]">≈ {formatUSD(product.sellPrice, exchangeRate)}</p>
            </div>
            <div>
              <p className="text-xs text-[#7D756B]">Marge</p>
              <p className="text-base font-bold text-[#237A4B] mt-0.5">{margin}%</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={onOpenStockEntry} className="px-5 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold">
              + Ajouter du stock
            </button>
            <button onClick={onEdit} className="px-5 py-2.5 rounded-xl bg-[#EFE6D8] text-[#8A6633] text-xs font-semibold">
              Modifier photo / infos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SalesListView = ({ sales, stats, onNewSale, onSelectSale, onOpenReceipt }) => {
  const [search, setSearch] = useState('');
  const filtered = sales.filter(
    (s) =>
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.clientName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EFE6D8] border border-[#E2D3BC] flex items-center justify-center text-[#9A743E]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1C1A17]">Ventes</h1>
            <p className="text-xs sm:text-sm text-[#7D756B]">Sélection visuelle des articles en photo et reçus clients.</p>
          </div>
        </div>

        <button
          onClick={onNewSale}
          className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs sm:text-sm font-medium flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle vente
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard icon={TrendingUp} label="Chiffre d'affaires" value={formatFC(stats.totalSalesRevenue)} trend="Total ventes" positive={stats.totalSalesRevenue > 0} neutral={stats.totalSalesRevenue === 0} />
        <KpiCard icon={FileText} label="Nombre de ventes" value={`${sales.length}`} trend="Factures" neutral />
        <KpiCard icon={CircleDollarSign} label="Montant encaissé" value={formatFC(stats.totalSalesCollected)} trend="Paiements reçus" positive={stats.totalSalesCollected > 0} neutral={stats.totalSalesCollected === 0} />
        <KpiCard icon={Clock} label="Reste à encaisser" value={formatFC(stats.totalReceivables)} trend="Créances" positive={false} neutral={stats.totalReceivables === 0} />
      </div>

      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une vente ou un client..."
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-4 py-2 text-xs sm:text-sm"
        />

        {filtered.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#7D756B]">Aucune vente enregistrée.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE9E0] text-[#8C8378] uppercase">
                  <th className="py-3 px-3">N°</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3">Articles</th>
                  <th className="py-3 px-3">Total</th>
                  <th className="py-3 px-3">Reste</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE8]">
                {filtered.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-3.5 px-3 font-bold">{sale.id}</td>
                    <td className="py-3.5 px-3 font-semibold">{sale.clientName}</td>
                    <td className="py-3.5 px-3">
                      <div className="flex -space-x-2">
                        {(sale.items || []).map((it, idx) => (
                          <ProductVisual key={idx} category={it.category} image={it.image} className="w-9 h-9" />
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-bold">{formatFC(sale.total)}</td>
                    <td className="py-3.5 px-3 text-[#C87A28] font-semibold">{formatFC(Math.max(0, sale.total - sale.paid))}</td>
                    <td className="py-3.5 px-3"><StatusBadge status={sale.status} /></td>
                    <td className="py-3.5 px-3 text-right space-x-1">
                      <button onClick={() => onOpenReceipt(sale)} className="p-1.5 rounded-lg hover:bg-[#EFE6D8]" title="Reçu">
                        <Printer className="w-4 h-4" />
                      </button>
                      <button onClick={() => onSelectSale(sale.id)} className="p-1.5 rounded-lg hover:bg-[#EFE6D8]" title="Détails">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const NewSaleView = ({ data, prefillClient, onCancel, onSave }) => {
  const [clientName, setClientName] = useState(prefillClient?.name || data.clients?.[0]?.name || '');
  const [clientPhone, setClientPhone] = useState(prefillClient?.phone || data.clients?.[0]?.phone || '+243 ');
  const [selectedClientId] = useState(data.clients?.[0]?.id || '');
  const [cart, setCart] = useState([]);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Mobile Money');
  const [createDelivery, setCreateDelivery] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState('Kinshasa');
  const [courierName, setCourierName] = useState('Patrick Moto');

  const subtotal = cart.reduce((acc, item) => acc + item.qty * item.price, 0);
  const total = subtotal + Number(deliveryFee || 0);
  const remaining = Math.max(0, total - Number(paidAmount || 0));

  const toggleProductInCart = (prod) => {
    const exists = cart.find((c) => c.productId === prod.id);
    const updated = exists
      ? cart.map((c) => (c.productId === prod.id ? { ...c, qty: c.qty + 1 } : c))
      : [
          ...cart,
          {
            productId: prod.id,
            name: prod.name,
            category: prod.category,
            image: prod.image,
            qty: 1,
            price: prod.sellPrice,
          },
        ];
    setCart(updated);
    setPaidAmount(updated.reduce((a, b) => a + b.qty * b.price, 0) + Number(deliveryFee || 0));
  };

  return (
    <div className="space-y-6">
      <div>
        <button onClick={onCancel} className="text-xs font-semibold text-[#7D756B] flex items-center gap-1 mb-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Retour aux ventes
        </button>
        <h1 className="text-2xl font-bold text-[#1C1A17]">Nouvelle vente</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-[#EAE3D9] space-y-3">
            <h2 className="text-sm font-bold">1. Cliquez sur la photo d'un article</h2>
            {(data.products || []).length === 0 ? (
              <p className="text-xs text-[#7D756B]">Aucun article en stock.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(data.products || []).map((prod) => {
                  const inCart = cart.find((c) => c.productId === prod.id);
                  return (
                    <div
                      key={prod.id}
                      onClick={() => toggleProductInCart(prod)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition ${
                        inCart ? 'bg-[#F8F2E8] border-[#C8A46E]' : 'bg-[#FAF7F2] border-[#EFE9E0] hover:border-[#C8A46E]'
                      }`}
                    >
                      <div className="h-24 rounded-lg bg-white overflow-hidden flex items-center justify-center mb-2 relative">
                        {prod.image ? (
                          <img src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
                        ) : (
                          <ProductVisual product={prod} className="w-12 h-12" />
                        )}
                        {inCart && (
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#181715] text-[#D4AF7A] text-xs font-bold flex items-center justify-center">
                            {inCart.qty}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold truncate">{prod.name}</p>
                      <p className="text-[11px] text-[#8A6633] font-semibold mt-0.5">{formatFC(prod.sellPrice)}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#EAE3D9] space-y-3 text-xs">
            <h2 className="text-sm font-bold">2. Client & Livraison</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nom du client *"
                className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="Téléphone"
                className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold cursor-pointer pt-1">
              <input type="checkbox" checked={createDelivery} onChange={(e) => setCreateDelivery(e.target.checked)} />
              Planifier une livraison coursier
            </label>
            {createDelivery && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input type="text" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Adresse" className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-1.5" />
                <input type="text" value={courierName} onChange={(e) => setCourierName(e.target.value)} placeholder="Coursier" className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-1.5" />
                <input type="number" min="0" value={deliveryFee} onChange={(e) => setDeliveryFee(Number(e.target.value))} placeholder="Frais livraison" className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-1.5" />
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EAE3D9] h-fit space-y-4 text-xs">
          <h2 className="text-base font-bold">Panier ({cart.length})</h2>
          {cart.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between py-2 border-b border-[#F2ECE3]">
              <div className="flex items-center gap-2 min-w-0">
                <ProductVisual category={item.category} image={item.image} className="w-8 h-8" />
                <span className="truncate font-semibold">{item.name} (x{item.qty})</span>
              </div>
              <span className="font-bold">{formatFC(item.qty * item.price)}</span>
            </div>
          ))}

          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-sm font-bold">
              <span>Total</span>
              <span>{formatFC(total)}</span>
            </div>
            <label className="block font-semibold">Montant encaissé (FC)</label>
            <input
              type="number"
              min="0"
              max={total}
              value={paidAmount}
              onChange={(e) => setPaidAmount(Number(e.target.value))}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-bold"
            />
            <div className="flex justify-between text-[#8A5A23] font-semibold">
              <span>Reste à payer :</span>
              <span>{formatFC(remaining)}</span>
            </div>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2"
            >
              <option value="Mobile Money">Mobile Money</option>
              <option value="Espèces">Espèces</option>
              <option value="Virement bancaire">Virement bancaire</option>
            </select>
          </div>

          <button
            disabled={cart.length === 0 || !clientName.trim()}
            onClick={() =>
              onSave({
                clientId: selectedClientId,
                clientName: clientName.trim(),
                clientPhone,
                items: cart,
                discount: 0,
                deliveryFee: Number(deliveryFee || 0),
                total,
                paid: Math.min(total, Number(paidAmount || 0)),
                paymentMethod,
                createDelivery,
                deliveryAddress,
                courierName,
              })
            }
            className="w-full py-3 rounded-xl bg-[#181715] text-white text-sm font-semibold disabled:opacity-40"
          >
            Valider la vente →
          </button>
        </div>
      </div>
    </div>
  );
};

const SaleDetailView = ({ sale, onBack, onOpenPayment, onOpenReceipt }) => {
  const remaining = Math.max(0, sale.total - sale.paid);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button onClick={onBack} className="text-xs font-semibold text-[#7D756B] flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Retour aux ventes
          </button>
          <h1 className="text-2xl font-bold">Vente {sale.id}</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={onOpenReceipt} className="px-4 py-2 rounded-xl bg-[#EFE6D8] text-[#8A6633] text-xs font-semibold flex items-center gap-1.5">
            <Printer className="w-4 h-4" /> Reçu
          </button>
          {remaining > 0 && (
            <button onClick={onOpenPayment} className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold">
              + Encaisser le solde
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-[#EAE3D9] space-y-4 text-xs">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-base font-bold">{sale.clientName}</p>
            <p className="text-[#7D756B]">{sale.clientPhone} • {sale.date}</p>
          </div>
          <StatusBadge status={sale.status} />
        </div>
        {(sale.items || []).map((it, idx) => (
          <div key={idx} className="flex items-center justify-between py-2 border-t border-[#F4EFE8]">
            <div className="flex items-center gap-3">
              <ProductVisual category={it.category} image={it.image} className="w-10 h-10" />
              <span className="font-semibold">{it.name} (x{it.qty})</span>
            </div>
            <span className="font-bold">{formatFC(it.qty * it.price)}</span>
          </div>
        ))}
        <div className="text-right pt-2 space-y-1">
          <p>Payé : <strong className="text-[#237A4B]">{formatFC(sale.paid)}</strong></p>
          <p>Reste : <strong className="text-[#C87A28]">{formatFC(remaining)}</strong></p>
          <p className="text-base font-bold">Total : {formatFC(sale.total)}</p>
        </div>
      </div>
    </div>
  );
};

const ReceiptModal = ({ sale, company, onClose, onCopyText }) => {
  const remaining = Math.max(0, sale.total - sale.paid);
  const text = [
    `*REÇU ${company.name.toUpperCase()}*`,
    `N° ${sale.id} • ${sale.date}`,
    `Client : ${sale.clientName}`,
    ...(sale.items || []).map((i) => `• ${i.name} (x${i.qty}) : ${formatFC(i.qty * i.price)}`),
    `Total : *${formatFC(sale.total)}*`,
    `Payé : ${formatFC(sale.paid)} | Reste : ${formatFC(remaining)}`,
  ].join('\n');

  return (
    <ModalWrapper title={`Reçu Client • ${sale.id}`} onClose={onClose}>
      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5 text-xs">
        <p className="font-bold text-center text-sm">{company.name}</p>
        <p className="text-center text-[#7D756B]">Client : {sale.clientName} • {sale.date}</p>
        {(sale.items || []).map((it, idx) => (
          <div key={idx} className="flex justify-between py-1 border-t border-[#EFE9E0]">
            <span>{it.name} (x{it.qty})</span>
            <strong>{formatFC(it.qty * it.price)}</strong>
          </div>
        ))}
        <div className="pt-2 border-t border-[#E5DDD0] text-right space-y-0.5">
          <p className="font-bold text-sm">Total : {formatFC(sale.total)}</p>
          <p className="text-[#237A4B]">Payé : {formatFC(sale.paid)}</p>
          <p className="text-[#C87A28] font-bold">Reste : {formatFC(remaining)}</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9] text-xs">Fermer</button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(text);
            onCopyText();
          }}
          className="px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Copy className="w-3.5 h-3.5" /> Copier pour WhatsApp
        </button>
      </div>
    </ModalWrapper>
  );
};

const OrdersView = ({ orders, selectedOrderId, onSelectOrder, onAdvanceStep, onOpenNewOrder }) => {
  const activeOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Commandes</h1>
          <p className="text-xs text-[#7D756B]">Fournisseurs & clients.</p>
        </div>
        <button onClick={onOpenNewOrder} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle commande
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-xs text-[#7D756B]">Aucune commande.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAE3D9] p-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE9E0] text-[#8C8378]">
                  <th className="py-2.5">N°</th>
                  <th className="py-2.5">Type</th>
                  <th className="py-2.5">Partenaire</th>
                  <th className="py-2.5">Total</th>
                  <th className="py-2.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE8]">
                {orders.map((o) => (
                  <tr key={o.id} onClick={() => onSelectOrder(o.id)} className="cursor-pointer hover:bg-[#FAF7F2]">
                    <td className="py-3 font-bold">{o.id}</td>
                    <td className="py-3">{o.type}</td>
                    <td className="py-3 font-semibold">{o.partner}</td>
                    <td className="py-3 font-bold">{formatFC(o.total)}</td>
                    <td className="py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeOrder && (
            <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-4 text-xs h-fit">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">{activeOrder.id}</h3>
                <StatusBadge status={activeOrder.status} />
              </div>
              <p className="text-[#7D756B]">{activeOrder.partner} • {activeOrder.date}</p>
              {activeOrder.step < 4 && (
                <button
                  onClick={() => onAdvanceStep(activeOrder.id)}
                  className="w-full py-2.5 rounded-xl bg-[#181715] text-white font-semibold"
                >
                  Étape suivante →
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ClientsListView = ({ clients, onOpenNewClient, onSelectClient }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">Clients ({clients.length})</h1>
        <p className="text-xs text-[#7D756B]">Vos clients et leur historique d'achats.</p>
      </div>
      <button onClick={onOpenNewClient} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
        <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouveau client
      </button>
    </div>
    <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 overflow-x-auto">
      {clients.length === 0 ? (
        <p className="text-center py-8 text-xs text-[#7D756B]">Aucun client.</p>
      ) : (
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#EFE9E0] text-[#8C8378]">
              <th className="py-2.5">Client</th>
              <th className="py-2.5">Téléphone</th>
              <th className="py-2.5">Adresse</th>
              <th className="py-2.5">Total dépensé</th>
              <th className="py-2.5">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE8]">
            {clients.map((c) => (
              <tr key={c.id} onClick={() => onSelectClient(c.id)} className="cursor-pointer hover:bg-[#FAF7F2]">
                <td className="py-3 font-bold">{c.name}</td>
                <td className="py-3">{c.phone}</td>
                <td className="py-3 text-[#7D756B]">{c.address}</td>
                <td className="py-3 font-bold">{formatFC(c.totalSpent)}</td>
                <td className="py-3"><StatusBadge status={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const ClientDetailView = ({ client, clientSales, onBack }) => (
  <div className="space-y-4">
    <button onClick={onBack} className="text-xs font-semibold text-[#7D756B] flex items-center gap-1">
      <ArrowLeft className="w-3.5 h-3.5" /> Retour
    </button>
    <div className="bg-white rounded-2xl border border-[#EAE3D9] p-6 space-y-2 text-xs">
      <h1 className="text-xl font-bold">{client.name}</h1>
      <p className="text-[#7D756B]">{client.phone} • {client.address}</p>
      <p className="font-bold text-sm pt-2">Total dépensé : {formatFC(client.totalSpent)}</p>
      <p>Achats enregistrés : {clientSales.length}</p>
    </div>
  </div>
);

const SuppliersView = ({ suppliers, onOpenNewSupplier }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">Fournisseurs ({suppliers.length})</h1>
        <p className="text-xs text-[#7D756B]">Vos partenaires d'approvisionnement.</p>
      </div>
      <button onClick={onOpenNewSupplier} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
        <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouveau fournisseur
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {suppliers.length === 0 ? (
        <div className="col-span-2 bg-white rounded-2xl p-8 text-center text-xs text-[#7D756B]">Aucun fournisseur.</div>
      ) : (
        suppliers.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <h3 className="font-bold text-sm">{s.name}</h3>
              <StatusBadge status={s.status} />
            </div>
            <p className="text-[#7D756B]">{s.country} • {s.specialty}</p>
            <p className="font-medium">{s.contact}</p>
          </div>
        ))
      )}
    </div>
  </div>
);

const MarketingView = ({ campaigns, stats, onOpenNewCampaign }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">Marketing & Publicité</h1>
        <p className="text-xs text-[#7D756B]">Campagnes réseaux sociaux et ROI.</p>
      </div>
      <button onClick={onOpenNewCampaign} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
        <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle campagne
      </button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <KpiCard icon={Receipt} label="Dépenses pub" value={formatFC(stats.adSpent)} trend="Investi" neutral />
      <KpiCard icon={Users} label="Prospects" value={`${stats.adLeads}`} trend="Contacts" neutral />
      <KpiCard icon={TrendingUp} label="ROI" value={`${stats.roi}x`} trend={`CA : ${formatFC(stats.adRevenue)}`} positive={stats.adRevenue > 0} neutral={stats.adRevenue === 0} />
    </div>
  </div>
);

const ExpensesView = ({ transactions, onOpenNewExpense }) => {
  const expenses = transactions.filter((t) => t.type === 'Dépense');
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dépenses</h1>
          <p className="text-xs text-[#7D756B]">Sorties d'argent et charges.</p>
        </div>
        <button onClick={onOpenNewExpense} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle dépense
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 overflow-x-auto">
        {expenses.length === 0 ? (
          <p className="text-center py-8 text-xs text-[#7D756B]">Aucune dépense.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE9E0] text-[#8C8378]">
                <th className="py-2.5">Date</th>
                <th className="py-2.5">Description</th>
                <th className="py-2.5">Catégorie</th>
                <th className="py-2.5 text-right">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EFE8]">
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-3 text-[#7D756B]">{e.date}</td>
                  <td className="py-3 font-semibold">{e.description}</td>
                  <td className="py-3">{e.category}</td>
                  <td className="py-3 text-right font-bold text-[#C84B31]">- {formatFC(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const FinancesView = ({ transactions, stats, monthlyGoal, onOpenNewTransaction }) => {
  const goalPct = monthlyGoal > 0 ? Math.min(100, Math.round((stats.totalSalesRevenue / monthlyGoal) * 100)) : 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Finances</h1>
          <p className="text-xs text-[#7D756B]">Encaissements, dépenses et solde.</p>
        </div>
        <button onClick={onOpenNewTransaction} className="px-4 py-2.5 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#D4AF7A]" /> Nouvelle transaction
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard icon={TrendingUp} label="Chiffre d'affaires" value={formatFC(stats.totalSalesRevenue)} trend="Total ventes" neutral />
        <KpiCard icon={CreditCard} label="Encaissements" value={formatFC(stats.encaissements)} trend="Entrées" positive={stats.encaissements > 0} neutral={stats.encaissements === 0} />
        <KpiCard icon={Receipt} label="Dépenses" value={formatFC(stats.depenses)} trend="Sorties" positive={false} neutral={stats.depenses === 0} />
        <KpiCard icon={CircleDollarSign} label="Solde disponible" value={formatFC(stats.soldeDisponible)} trend="Caisse" positive={stats.soldeDisponible > 0} neutral={stats.soldeDisponible === 0} />
      </div>
      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-2 text-xs">
        <div className="flex justify-between font-bold">
          <span>Objectif mensuel</span>
          <span>{goalPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#EFE9E0] overflow-hidden">
          <div className="h-full bg-[#C8A46E]" style={{ width: `${goalPct}%` }} />
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 overflow-x-auto">
        {transactions.length === 0 ? (
          <p className="text-center py-8 text-xs text-[#7D756B]">Aucune transaction.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE9E0] text-[#8C8378]">
                <th className="py-2.5">Date</th>
                <th className="py-2.5">Type</th>
                <th className="py-2.5">Description</th>
                <th className="py-2.5 text-right">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EFE8]">
              {transactions.map((t) => {
                const isIn = t.type === 'Encaissement';
                return (
                  <tr key={t.id}>
                    <td className="py-3 text-[#7D756B]">{t.date}</td>
                    <td className="py-3 font-semibold">{t.type}</td>
                    <td className="py-3">{t.description}</td>
                    <td className={`py-3 text-right font-bold ${isIn ? 'text-[#237A4B]' : 'text-[#C84B31]'}`}>
                      {isIn ? '+' : '-'} {formatFC(t.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const ReportsView = ({ data, stats, onImportData }) => {
  const importRef = useRef(null);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aven-business-sauvegarde-${TODAY_STR.replace(/\//g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        onImportData(parsed);
      } catch (err) {
        console.error('Fichier JSON invalide:', err);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Rapports & Sauvegarde</h1>
          <p className="text-xs text-[#7D756B]">Synthèse et sauvegarde JSON portable.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportJson} className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-[#D4AF7A]" /> Exporter JSON
          </button>
          <input ref={importRef} type="file" accept="application/json" onChange={handleFileImport} className="hidden" />
          <button onClick={() => importRef.current?.click()} className="px-4 py-2 rounded-xl bg-white border border-[#EAE3D9] text-xs font-semibold flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" /> Importer JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard icon={TrendingUp} label="Chiffre d'affaires" value={formatFC(stats.totalSalesRevenue)} trend="Total cumulé" neutral />
        <KpiCard icon={Receipt} label="Dépenses" value={formatFC(stats.depenses)} trend="Charges" neutral />
        <KpiCard icon={CircleDollarSign} label="Résultat net" value={formatFC(stats.encaissements - stats.depenses)} trend="Trésorerie" positive={stats.encaissements >= stats.depenses} />
      </div>
    </div>
  );
};

const SettingsView = ({
  data,
  cloudStatus,
  onOpenFirebaseModal,
  onUpdateCompany,
  onUpdateAuth,
  onAddCategory,
  onOpenResetModal,
  onRestoreDemo,
}) => {
  const [companyForm, setCompanyForm] = useState(data.company);
  const [ownerName, setOwnerName] = useState(data.adminProfile?.fullName || data.ownerName || 'Tricia Vuadi');
  const [authForm, setAuthForm] = useState(data.auth || INITIAL_DATA.auth);
  const [newCatName, setNewCatName] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Paramètres</h1>
        <p className="text-xs text-[#7D756B]">Sécurité, code PIN, synchronisation Cloud, taux USD/FC et réinitialisation.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
        <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#9A743E]" /> Sécurité & Code PIN
          </h2>
          <div>
            <label className="block font-semibold mb-1">E-mail de connexion</label>
            <input
              type="email"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Code PIN secret</label>
            <input
              type="text"
              value={authForm.pin}
              onChange={(e) => setAuthForm({ ...authForm, pin: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-mono font-bold"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={authForm.autoLockOnLeave}
              onChange={(e) => setAuthForm({ ...authForm, autoLockOnLeave: e.target.checked })}
            />
            <span>Verrouiller automatiquement en quittant l'onglet</span>
          </label>
          <button
            onClick={() => onUpdateAuth(authForm)}
            className="w-full py-2.5 rounded-xl bg-[#181715] text-white font-semibold"
          >
            Enregistrer le code PIN
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-3">
          <h2 className="text-base font-bold">Entreprise & Taux USD/FC</h2>
          <div>
            <label className="block font-semibold mb-1">Nom de l'administratrice</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Nom de l'entreprise</label>
            <input
              type="text"
              value={companyForm.name}
              onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Taux du jour (1 USD = ? FC)</label>
            <input
              type="number"
              value={companyForm.exchangeRate || 2850}
              onChange={(e) => setCompanyForm({ ...companyForm, exchangeRate: Number(e.target.value) })}
              className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-bold"
            />
          </div>
          <button
            onClick={() => onUpdateCompany(companyForm, ownerName)}
            className="w-full py-2.5 rounded-xl bg-[#EFE6D8] text-[#8A6633] font-semibold"
          >
            Mettre à jour
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#EAE3D9] p-5 space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#9A743E]" /> Cloud & Données
            </h2>
            <p className="text-[#7D756B]">
              État actuel : <strong>{cloudStatus === 'synced' ? 'Synchronisé Cloud' : 'Stockage local'}</strong>
            </p>
            <button
              onClick={onOpenFirebaseModal}
              className="w-full py-2 rounded-xl bg-[#181715] text-white font-semibold"
            >
              Configurer la synchro Cloud (Firebase)
            </button>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nouvelle catégorie..."
                className="flex-1 bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-1.5"
              />
              <button
                onClick={() => {
                  onAddCategory(newCatName);
                  setNewCatName('');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#EFE6D8] text-[#8A6633] font-semibold"
              >
                + Cat.
              </button>
            </div>

            <button
              onClick={onOpenResetModal}
              className="w-full py-2.5 rounded-xl bg-[#C84B31] text-white font-semibold flex items-center justify-center gap-1.5 mt-2"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Démarrer à zéro
            </button>
            <button
              onClick={onRestoreDemo}
              className="w-full py-2 rounded-xl border border-[#EAE3D9] text-[#6E665D]"
            >
              Restaurer données démo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// COMPOSANTS PARTAGÉS & MODALES
// ============================================================================
const StatusBadge = ({ status }) => {
  const styles = {
    Payé: 'bg-[#E6F5ED] text-[#237A4B]',
    Livré: 'bg-[#E6F5ED] text-[#237A4B]',
    Livrée: 'bg-[#E6F5ED] text-[#237A4B]',
    Actif: 'bg-[#E6F5ED] text-[#237A4B]',
    'En stock': 'bg-[#E6F5ED] text-[#237A4B]',
    Partiel: 'bg-[#FDF1DE] text-[#C87A28]',
    'En cours': 'bg-[#FDF1DE] text-[#C87A28]',
    'En route': 'bg-[#FDF1DE] text-[#C87A28]',
    'En préparation': 'bg-[#ECEBFF] text-[#5B4BC4]',
    'Stock faible': 'bg-[#FDF1DE] text-[#C87A28]',
    'En attente': 'bg-[#FDECEB] text-[#C84B31]',
    Rupture: 'bg-[#FDECEB] text-[#C84B31]',
    Retour: 'bg-[#FDECEB] text-[#C84B31]',
    Réceptionnée: 'bg-[#ECEBFF] text-[#5B4BC4]',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${styles[status] || 'bg-[#EFECE6] text-[#5C554C]'}`}>
      {status}
    </span>
  );
};

const KpiCard = ({ icon: Icon, label, value, subValue, trend, positive = true, neutral = false }) => (
  <div className="bg-white rounded-2xl p-5 border border-[#EAE3D9] shadow-[0_2px_10px_rgba(28,26,23,0.02)]">
    <div className="flex items-start gap-3.5">
      <div className="w-11 h-11 rounded-full bg-[#F6EFE4] flex items-center justify-center text-[#9E7740] shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-[#7D756B] font-medium truncate">{label}</p>
        <p className="text-xl font-bold text-[#1C1A17] mt-1 truncate">{value}</p>
        {subValue && <p className="text-[11px] font-semibold text-[#9A743E]">{subValue}</p>}
        <p
          className={`text-[11px] font-medium mt-1 truncate ${
            neutral ? 'text-[#7D756B]' : positive ? 'text-[#237A4B]' : 'text-[#C87A28]'
          }`}
        >
          {trend}
        </p>
      </div>
    </div>
  </div>
);

const ModalWrapper = ({ title, subtitle, onClose, children }) => (
  <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#EAE3D9] max-w-md w-full p-6 shadow-2xl space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#1C1A17]">{title}</h3>
          {subtitle && <p className="text-xs text-[#7D756B] mt-0.5">{subtitle}</p>}
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#FAF7F2] text-[#7D756B]">
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const PaymentModal = ({ sale, onClose, onSave }) => {
  const remaining = Math.max(0, sale.total - sale.paid);
  const [amount, setAmount] = useState(remaining);
  const [method, setMethod] = useState('Mobile Money');
  const [note, setNote] = useState('');

  return (
    <ModalWrapper title="Enregistrer un paiement" subtitle={`${sale.clientName} • ${sale.id}`} onClose={onClose}>
      <div className="space-y-3 text-xs">
        <input type="number" min="1" max={remaining} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold" />
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm">
          <option value="Mobile Money">Mobile Money</option>
          <option value="Espèces">Espèces</option>
          <option value="Virement bancaire">Virement bancaire</option>
        </select>
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => onSave(sale.id, amount, method, note)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Enregistrer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const StockEntryModal = ({ products, defaultProductId, onClose, onSave }) => {
  const [productId, setProductId] = useState(defaultProductId || products[0]?.id);
  const selectedProd = products.find((p) => p.id === productId) || products[0];
  const [qty, setQty] = useState(10);
  const [unitCost, setUnitCost] = useState(selectedProd?.buyPrice || 0);

  return (
    <ModalWrapper title="Entrée de stock" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <select
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            const found = products.find((p) => p.id === e.target.value);
            if (found) setUnitCost(found.buyPrice);
          }}
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name} (Stock : {p.stock})</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min="1" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-bold" />
          <input type="number" min="0" value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => onSave(productId, qty, unitCost)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Valider</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewClientModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({ name: '', phone: '+243 ', email: '', address: 'Kinshasa', status: 'Actif', notes: '' });
  return (
    <ModalWrapper title="Nouveau client" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <input type="text" placeholder="Nom complet *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Téléphone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Adresse" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => form.name.trim() && onSave(form)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Enregistrer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewOrderModal = ({ suppliers, clients, products, onClose, onSave }) => {
  const [type, setType] = useState('Fournisseur');
  const [partner, setPartner] = useState(suppliers[0]?.name || 'Fournisseur');
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [qty, setQty] = useState(5);
  const selectedProd = products.find((p) => p.id === productId);

  return (
    <ModalWrapper title="Nouvelle commande" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPartner(e.target.value === 'Fournisseur' ? suppliers[0]?.name || 'Fournisseur' : clients[0]?.name || 'Client');
          }}
          className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="Fournisseur">Commande Fournisseur</option>
          <option value="Client">Commande Client</option>
        </select>
        <input type="text" value={partner} onChange={(e) => setPartner(e.target.value)} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        {products.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="col-span-2 bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm">
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm font-bold" />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button
            onClick={() => {
              const unitPrice = selectedProd ? (type === 'Fournisseur' ? selectedProd.buyPrice : selectedProd.sellPrice) : 20000;
              const total = qty * unitPrice;
              onSave({
                type,
                partner,
                location: type === 'Fournisseur' ? 'Import' : 'Local',
                expectedDate: '15/12/2026',
                paymentMethod: 'Virement',
                ref: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
                subtotal: total,
                shipping: 0,
                importFee: 0,
                total,
                items: selectedProd
                  ? [{ productId: selectedProd.id, name: selectedProd.name, category: selectedProd.category, image: selectedProd.image, qty, unitPrice }]
                  : [{ name: 'Lot marchandises', category: 'Sacs', qty, unitPrice }],
              });
            }}
            className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold"
          >
            Créer
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewTransactionModal = ({ onClose, onSave }) => {
  const [type, setType] = useState('Dépense');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Achats marchandises');
  const [amount, setAmount] = useState(0);

  return (
    <ModalWrapper title="Nouvelle transaction" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <select value={type} onChange={(e) => setType(e.target.value)} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm">
          <option value="Encaissement">Encaissement (Entrée)</option>
          <option value="Dépense">Dépense (Sortie)</option>
        </select>
        <input type="text" placeholder="Description *" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="number" min="1" placeholder="Montant en FC *" value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => description.trim() && amount > 0 && onSave({ type, description, category, amount })} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Enregistrer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewSupplierModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({ name: '', country: 'Chine', specialty: 'Mode', contact: '', email: '' });
  return (
    <ModalWrapper title="Nouveau fournisseur" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <input type="text" placeholder="Nom *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Pays" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Contact" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => form.name.trim() && onSave(form)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Enregistrer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewCampaignModal = ({ categories, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: '',
    subtitle: 'Campagne en ligne',
    category: categories[0]?.name || 'Sacs',
    platform: 'Meta & TikTok',
    budget: 0,
    spent: 0,
    leads: 0,
    salesCount: 0,
    revenue: 0,
  });
  return (
    <ModalWrapper title="Nouvelle campagne" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <input type="text" placeholder="Nom *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="number" placeholder="Budget (FC)" value={form.budget || ''} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => form.name.trim() && onSave(form)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Créer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

const NewDeliveryModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({
    clientName: '',
    clientPhone: '+243 ',
    address: '',
    courierName: 'Patrick Moto',
    deliveryFee: 5000,
    amountToCollect: 0,
    itemsSummary: '',
  });
  return (
    <ModalWrapper title="Planifier une livraison" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <input type="text" placeholder="Client *" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Adresse *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="text" placeholder="Coursier" value={form.courierName} onChange={(e) => setForm({ ...form, courierName: e.target.value })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm" />
        <input type="number" placeholder="Montant à encaisser (FC)" value={form.amountToCollect || ''} onChange={(e) => setForm({ ...form, amountToCollect: Number(e.target.value) })} className="w-full bg-[#FAF7F2] border border-[#EAE3D9] rounded-xl px-3.5 py-2 text-sm font-bold" />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D9]">Annuler</button>
          <button onClick={() => form.clientName.trim() && onSave(form)} className="px-5 py-2 rounded-xl bg-[#181715] text-white font-semibold">Planifier</button>
        </div>
      </div>
    </ModalWrapper>
  );
};
