import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  X,
  Sparkles,
  Phone,
  MessageSquare,
  Menu,
  ArrowRight,
  ChevronDown,
  Award,
  Factory,
  ShieldCheck,
  MapPin,
  Truck,
} from 'lucide-react';

import { CATEGORIES } from '../constants';
import type { CategoryData } from '../constants/categories';
import { useCart } from '../features/orders/hooks/useCart';
import CartDrawer from '../features/orders/components/CartDrawer';
import { useToast, useDebounce } from '../shared/hooks';
import { useProducts, ProductDetailModal, ShortlistDrawer, RecentlyViewedPill } from '../features/products';
import { CategoryMegaMenu, useCategories } from '../features/categories';
import { authApi } from '../features/auth';
import { searchApi, type SearchResults } from '../features/search';
import type { Product } from '../shared/types/models.types';
import FloatingActionDock from '../shared/components/FloatingActionDock/FloatingActionDock';
import CatalogueDownloadModal from '../shared/components/CatalogueDownload/CatalogueDownloadModal';
import { STORE_LOCATION_CONFIG } from '../config/storeLocationConfig';

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  // Navigation & Platform States
  const [platformMode, setPlatformMode] = useState<'events' | 'boutique'>('events');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyleFilter, setSelectedStyleFilter] = useState('All');

  // Products from API (replaces CATALOG_PRODUCTS static import)
  const { products, isLoading: isLoadingProducts, refetch: refetchProducts, error: productsError } = useProducts();
  const { categories: liveCategories } = useCategories();

  // Synchronize menu categories with dynamic database tree while preserving rich visual metadata (icons, promo, images)
  const menuCategories = useMemo<CategoryData[]>(() => {
    if (!liveCategories || liveCategories.length === 0) {
      return CATEGORIES;
    }

    return CATEGORIES.map((staticCat) => {
      const liveCat = liveCategories.find((c) => c.id === staticCat.id || c.slug === staticCat.id);
      if (!liveCat) return staticCat;

      // Update subcategories titles/names from live DB if present
      const updatedSubsections = staticCat.subsections.map((sub) => {
        const liveSub = liveCat.children?.find((s) => s.id === sub.id || s.slug === sub.id || s.slug === `${staticCat.id}-${sub.id}`);
        return {
          ...sub,
          title: liveSub?.name || sub.title,
          image: liveSub?.image || sub.image,
        };
      });

      // Append any live subcategories not present in static list
      const extraSubsections = (liveCat.children || [])
        .filter((s) => !staticCat.subsections.some((sub) => sub.id === s.id || sub.id === s.slug || `${staticCat.id}-${sub.id}` === s.slug))
        .map((s) => ({
          id: s.id,
          title: s.name,
          description: s.description || `${s.name} collection for events and celebrations`,
          image: s.image || staticCat.subsections[0]?.image || '',
          popularItems: (Array.isArray(s.popularItems) ? s.popularItems : []) as string[],
        }));

      return {
        ...staticCat,
        title: (liveCat.shortTitle || liveCat.name || staticCat.title).toUpperCase(),
        shortTitle: liveCat.shortTitle || liveCat.name || staticCat.shortTitle,
        subsections: [...updatedSubsections, ...extraSubsections],
      };
    });
  }, [liveCategories]);

  // Global Search states
  const [searchResults, setSearchResults] = useState<SearchResults>({ orders: [], quotes: [], posts: [] });
  const [localProductResults, setLocalProductResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const desktopSearchRef = useRef<HTMLFormElement>(null);
  const mobileSearchRef = useRef<HTMLFormElement>(null);
  const responsiveSearchRef = useRef<HTMLFormElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const cat = p.get('category');
      if (cat) return cat;
      const stored = sessionStorage.getItem('storefront_selected_category');
      if (stored) return stored;
    } catch {}
    return 'all';
  });
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const sub = p.get('subcategory');
      if (sub) return sub;
      const stored = sessionStorage.getItem('storefront_selected_subcategory');
      if (stored) return stored;
    } catch {}
    return 'all';
  });

  // Persist storefront category & subcategory selection in sessionStorage
  useEffect(() => {
    if (location.pathname === '/') {
      try {
        if (selectedCategory !== 'all') {
          sessionStorage.setItem('storefront_selected_category', selectedCategory);
        } else {
          sessionStorage.removeItem('storefront_selected_category');
        }
        if (selectedSubcategory !== 'all') {
          sessionStorage.setItem('storefront_selected_subcategory', selectedSubcategory);
        } else {
          sessionStorage.removeItem('storefront_selected_subcategory');
        }
      } catch {}
    }
  }, [selectedCategory, selectedSubcategory, location.pathname]);

  // Mega-Menu & Mobile Nav States
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null);
  const [isMegaMenuPinned, setIsMegaMenuPinned] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileCategory, setExpandedMobileCategory] = useState<string | null>('wedding');

  const menuLeaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals & UI states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isShortlistOpen, setIsShortlistOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [downloadInitialCategory, setDownloadInitialCategory] = useState<string>('all');

  const handleOpenDownloadCatalogue = (categoryId?: string) => {
    setDownloadInitialCategory(categoryId || 'all');
    setIsDownloadModalOpen(true);
  };
  const [selectedProductDetail, setSelectedProductDetail] = useState<{
    id: string;
    name: string;
    price: number;
    image: string;
    style: string;
    rating: number;
    reviews: number;
    description: string;
    features: string[];
    categoryId?: string;
    subcategoryId?: string;
  } | null>(null);

  // Authenticated user state
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; id?: string } | null>(null);

  // Custom Toast hook
  const { toastMessage, showToast } = useToast();

  // Restore authenticated session from backend on mount
  useEffect(() => {
    authApi.getMe().then((user) => {
      if (user) {
        setCurrentUser(user);
      }
    }).catch(() => {
      // Offline / not logged in
    });
  }, []);

  // Clean /#catalog or #catalog from URL if present and scroll smoothly
  useEffect(() => {
    if (window.location.hash === '#catalog' || window.location.hash === '#/catalog') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location]);

  // Debounced search query for backend calls
  const debouncedSearchQuery = useDebounce(searchQuery, 250);

  // Fetch backend results (Orders / Quotes) for authenticated users
  useEffect(() => {
    const query = debouncedSearchQuery.trim();
    if (!query) {
      setSearchResults({ orders: [], quotes: [], posts: [] });
      return;
    }

    if (currentUser) {
      setIsSearching(true);
      searchApi.search(query)
        .then((res) => {
          setSearchResults(res);
        })
        .catch((err) => {
          console.error('Global search error:', err);
        })
        .finally(() => {
          setIsSearching(false);
        });
    }
  }, [debouncedSearchQuery, currentUser]);

  // Handle click outside to close suggestion lists
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      const clickedDesktop = desktopSearchRef.current?.contains(target);
      const clickedMobile = mobileSearchRef.current?.contains(target);
      const clickedResponsive = responsiveSearchRef.current?.contains(target);
      if (!clickedDesktop && !clickedMobile && !clickedResponsive) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Update query and filter products instantly on the client
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setShowSuggestions(true);

    if (!val.trim()) {
      setLocalProductResults([]);
      setSearchResults({ orders: [], quotes: [], posts: [] });
      return;
    }

    const query = val.toLowerCase().trim();
    const matches = products.filter((item) => {
      const feats = Array.isArray(item.features) ? item.features : [];
      return (
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query)) ||
        (item.categoryId && item.categoryId.toLowerCase().includes(query)) ||
        (item.subcategoryId && item.subcategoryId.toLowerCase().includes(query)) ||
        feats.some((f: any) => typeof f === 'string' && f.toLowerCase().includes(query))
      );
    });

    setLocalProductResults(matches.slice(0, 5) as any); // Limit to 5 suggestions
  };

  // Submit search form (Redirect to home page catalog)
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    if (location.pathname !== '/') {
      navigate('/');
    }

    setIsMobileMenuOpen(false);

    setTimeout(() => {
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleSelectProduct = (product: any) => {
    setSelectedProductDetail(product);
    setShowSuggestions(false);
    setIsMobileMenuOpen(false);
    setSearchQuery('');
  };

  const handleSelectOrder = (order: any) => {
    try {
      navigator.clipboard.writeText(order.orderNumber);
      showToast(`📋 Order Reference "${order.orderNumber}" copied to clipboard!`);
    } catch {
      showToast(`Order Reference: ${order.orderNumber}`);
    }
    setShowSuggestions(false);
  };

  const handleSelectQuote = (quote: any) => {
    try {
      navigator.clipboard.writeText(quote.id);
      showToast(`📋 Quote ID copied to clipboard!`);
    } catch {
      showToast(`Quote: ${quote.venue} (${quote.status})`);
    }
    setShowSuggestions(false);
  };

  const popularKeywords = [
    { label: 'Plastic Chairs', emoji: '🪑' },
    { label: 'Chafing Dishes', emoji: '🍲' },
    { label: 'Mandaps', emoji: '🎪' },
    { label: 'Bhatti Stoves', emoji: '🔥' },
    { label: 'Desert Coolers', emoji: '❄️' },
    { label: 'VIP Carpets', emoji: '🌟' },
  ];

  const handleQuickKeywordClick = (keyword: string) => {
    handleSearchChange(keyword);
    if (location.pathname !== '/') {
      navigate('/');
    }
    setShowSuggestions(false);
    setTimeout(() => {
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 120);
  };

  const renderQuickSuggestions = () => (
    <div style={{ padding: '14px 16px', background: '#ffffff', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#8c734b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
        <Sparkles size={13} color="#d4af37" />
        <span>Popular Searches &amp; Quick Filters</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {popularKeywords.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => handleQuickKeywordClick(item.label)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              color: '#1e293b',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#fef3c7';
              e.currentTarget.style.borderColor = '#d4af37';
              e.currentTarget.style.color = '#92400e';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#f8fafc';
              e.currentTarget.style.borderColor = '#e2e8f0';
              e.currentTarget.style.color = '#1e293b';
            }}
          >
            <span>{item.emoji}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderSuggestions = () => {
    const hasProducts = localProductResults.length > 0;
    const hasOrders = searchResults.orders && searchResults.orders.length > 0;
    const hasQuotes = searchResults.quotes && searchResults.quotes.length > 0;

    if (!hasProducts && !hasOrders && !hasQuotes) {
      return (
        <div className="no-results">
          <p>No matches found for "<strong>{searchQuery}</strong>"</p>
        </div>
      );
    }

    return (
      <div className="suggestions-scroll-container">
        {/* Products Section */}
        {hasProducts && (
          <div className="suggestion-group">
            <div className="group-header">Catalog Items</div>
            {localProductResults.map((product) => (
              <div
                key={product.id}
                className="suggestion-item product-item"
                onClick={() => handleSelectProduct(product)}
              >
                <div className="product-thumb">
                  <img src={product.image} alt={product.name} />
                </div>
                <div className="item-details">
                  <div className="item-name">{product.name}</div>
                  <div className="item-meta">
                    <span className="style-tag">{product.style}</span>
                    <span className="price-tag">
                      {product.showPrice !== false && product.price > 0
                        ? `₹${product.price.toLocaleString()}`
                        : 'Price on Request'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Orders Section */}
        {hasOrders && (
          <div className="suggestion-group">
            <div className="group-header">Your Orders</div>
            {searchResults.orders.map((order) => (
              <div
                key={order.id}
                className="suggestion-item order-item"
                onClick={() => handleSelectOrder(order)}
              >
                <div className="item-icon-wrapper">📦</div>
                <div className="item-details">
                  <div className="item-name">{order.orderNumber} - {order.customerName}</div>
                  <div className="item-meta">
                    <span className="status-tag">{order.status}</span>
                    <span className="price-tag">₹{order.grandTotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quotes Section */}
        {hasQuotes && (
          <div className="suggestion-group">
            <div className="group-header">Bespoke Quotes</div>
            {searchResults.quotes.map((quote) => (
              <div
                key={quote.id}
                className="suggestion-item quote-item"
                onClick={() => handleSelectQuote(quote)}
              >
                <div className="item-icon-wrapper">📋</div>
                <div className="item-details">
                  <div className="item-name">{quote.venue} ({quote.scale})</div>
                  <div className="item-meta">
                    <span className="status-tag">{quote.status}</span>
                    <span className="price-tag">Est: ₹{quote.estimated.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };


  // Cart Custom Hook
  const {
    cart,
    setCart,
    shortlist,
    handleAddToCart,
    handleDecrementCart,
    handleRemoveFromCart,
    handleToggleShortlist
  } = useCart(showToast);

  // Handle Mega-Menu Hover interactions
  const handleCategoryMouseEnter = (catId: string) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    if (menuLeaveTimeoutRef.current) {
      clearTimeout(menuLeaveTimeoutRef.current);
      menuLeaveTimeoutRef.current = null;
    }
    setHoveredCategory(catId);
    const catData = CATEGORIES.find((c) => c.id === catId);
    if (catData && catData.subsections.length > 0) {
      setHoveredSubcategory((prev) => {
        // If current hoveredSubcategory belongs to this category, keep it; else reset to first subsection
        const exists = catData.subsections.some((s) => s.id === prev);
        return exists ? prev : catData.subsections[0].id;
      });
    }
  };

  const handleCategoryMouseLeave = () => {
    if (isMegaMenuPinned) return;
    menuLeaveTimeoutRef.current = setTimeout(() => {
      setHoveredCategory(null);
    }, 220);
  };

  const handleCategoryClick = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedSubcategory('all');
    setSelectedStyleFilter('All');
    setHoveredCategory(null);
    setIsMegaMenuPinned(false);
    setIsMobileMenuOpen(false);

    if (location.pathname !== '/') {
      navigate('/');
    }
    setTimeout(() => {
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleSubcategoryClick = (catId: string, subId: string) => {
    setSelectedCategory(catId);
    setSelectedSubcategory(subId);
    setSelectedStyleFilter('All');
    setHoveredCategory(null);
    setIsMegaMenuPinned(false);
    setIsMobileMenuOpen(false);

    if (location.pathname !== '/') {
      navigate('/');
    }
    setTimeout(() => {
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleSelectProductDetail = (item: any) => {
    setHoveredCategory(null);
    setIsMegaMenuPinned(false);
    setIsMobileMenuOpen(false);
    setSelectedProductDetail(item);
  };

  return (
    <div className="app">

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="toast">
          <Sparkles className="toast-icon" />
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}


      {/* PRIMARY HEADER */}
      <header className="header">
        <div className="header-container">

          {/* MOBILE MENU TOGGLE */}
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open categories menu"
          >
            <Menu className="icon" />
          </button>

          {/* LOGO AREA - BRAND SPEC: Shiv Shakti Events Mart c/o Shiv Shakti Dyeing & Tent Works */}
          <Link
            to="/"
            className="logo"
            style={{ textDecoration: 'none' }}
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubcategory('all');
              setSearchQuery('');
              setSelectedStyleFilter('All');
            }}
            aria-label="Shiv Shakti Events Mart c/o Shiv Shakti Dyeing &amp; Tent Works"
          >
            <div className="brand-header-lockup">
              <span className="brand-primary-name">Shiv Shakti Events Mart</span>
              <span className="brand-circle-symbol" title="c/o Shiv Shakti Dyeing &amp; Tent Works">c/o</span>
              <div className="brand-sub-unit">
                <span className="parent-firm-title">Shiv Shakti</span>
                <span className="parent-firm-dept">Dyeing &amp; Tent Works.</span>
              </div>
            </div>
          </Link>

          {/* ACTION ICONS & SEARCH */}
          <div className="actions">

            {/* SEARCH TRIGGER */}
            <form onSubmit={handleSearchSubmit} className="search-box-container" ref={desktopSearchRef}>
              <div className="search-box">
                <Search className="search-icon" />
                <input
                  type="text"
                  placeholder="Search mandaps, chairs, tents, crockery..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label="Search wedding and event infrastructure"
                />
                {(searchQuery || isSearching) && (
                  <div className="search-controls" style={{ display: 'flex', alignItems: 'center' }}>
                    {isSearching ? (
                      <span className="search-spinner" />
                    ) : (
                      <button type="button" onClick={() => handleSearchChange('')} className="clear-btn" aria-label="Clear search">
                        <X className="icon" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              {/* Dropdown Suggestions */}
              {showSuggestions && (
                <div className="search-suggestions-dropdown">
                  {searchQuery.trim() !== '' ? renderSuggestions() : renderQuickSuggestions()}
                </div>
              )}
            </form>

            {/* STORE LOCATION BUTTON */}
            <a
              href={STORE_LOCATION_CONFIG.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="location-nav-btn"
              title={`Store & Workshop Location: ${STORE_LOCATION_CONFIG.address} (Click to open Google Maps)`}
              aria-label="Store Location on Google Maps"
            >
              <MapPin className="icon" />
              <span className="location-btn-text">Location</span>
            </a>

            {/* FAVORITES BUTTON */}
            <button
              onClick={() => setIsShortlistOpen(true)}
              className="action-btn"
              title="View Shortlist"
            >
              <Heart className="icon" />
              {shortlist.length > 0 && (
                <span className="badge">
                  {shortlist.length}
                </span>
              )}
            </button>

            {/* CART / BOOKING BUTTON */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="cart-btn"
            >
              <ShoppingBag className="icon" />
              <span className="text">
                Bookings
              </span>
              <span className="count">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </button>

            {/* USER LOGIN / PROFILE BUTTON */}
            {currentUser ? (
              <Link to="/login" className="action-btn logged-in" title={`Welcome, ${currentUser.name}`}>
                <User className="icon" />
                <span className="user-dot"></span>
              </Link>
            ) : (
              <Link to="/login" className="login-nav-btn" title="Sign In / Create Account">
                <User className="icon" />
                <span className="btn-text">Sign In</span>
              </Link>
            )}

            {/* ADMIN PANEL BUTTON — only for ADMIN role */}
            {currentUser && (currentUser as any).role === 'ADMIN' && (
              <Link
                to="/admin"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '6px 12px', borderRadius: '7px',
                  background: 'linear-gradient(135deg, #312e81, #4c1d95)',
                  color: '#a5b4fc', textDecoration: 'none',
                  fontSize: '0.75rem', fontWeight: '700', letterSpacing: '0.05em',
                  border: '1px solid #4338ca', transition: 'opacity 0.15s',
                  flexShrink: 0,
                }}
                title="Admin Dashboard"
              >
                ⚙ Admin
              </Link>
            )}

          </div>
        </div>

        {/* ==========================================
            RESPONSIVE SEARCH BAR FOR TABLET & MOBILE
           ========================================== */}
        <div className="header-responsive-search" id="header-responsive-search-bar">
          <div className="responsive-search-inner">
            <form onSubmit={handleSearchSubmit} className="responsive-search-form" ref={responsiveSearchRef}>
              <div className="responsive-search-box">
                <Search className="search-icon" />
                <input
                  type="text"
                  placeholder="Search mandaps, chairs, tents, crockery..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label="Search wedding and event infrastructure"
                />
                {(searchQuery || isSearching) && (
                  <div className="search-controls">
                    {isSearching ? (
                      <span className="search-spinner" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSearchChange('')}
                        className="clear-btn"
                        aria-label="Clear search query"
                      >
                        <X className="icon" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              {/* Responsive Dropdown Suggestions */}
              {showSuggestions && (
                <div className="search-suggestions-dropdown responsive-search-dropdown">
                  {searchQuery.trim() !== '' ? renderSuggestions() : renderQuickSuggestions()}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* ==========================================
            MEGA-MENU CATEGORY NAVIGATION BAR
           ========================================== */}
        <CategoryMegaMenu
          categories={menuCategories}
          selectedCategory={selectedCategory}
          hoveredCategory={hoveredCategory}
          hoveredSubcategory={hoveredSubcategory}
          onCategoryMouseEnter={handleCategoryMouseEnter}
          onCategoryMouseLeave={handleCategoryMouseLeave}
          onSubcategoryHover={(subId) => setHoveredSubcategory(subId)}
          onCategoryClick={handleCategoryClick}
          onSubcategoryClick={handleSubcategoryClick}
          onOpenDownloadCatalogue={handleOpenDownloadCatalogue}
        />
      </header>

      {/* MOBILE NAVIGATION DRAWER */}
      <div className={`mobile-category-drawer ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="drawer-header">
          <div className="drawer-logo">
            <div className="brand-header-lockup">
              <span className="brand-primary-name">Shiv Shakti Events Mart</span>
              <span className="brand-circle-symbol">c/o</span>
              <div className="brand-sub-unit">
                <span className="parent-firm-title">Shiv Shakti</span>
                <span className="parent-firm-dept">Dyeing &amp; Tent Works.</span>
              </div>
            </div>
            <span className="drawer-subtitle">Browse Categories</span>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="drawer-close-btn"
            aria-label="Close menu"
          >
            <X className="icon" />
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="drawer-search-container" ref={mobileSearchRef}>
          <div className="drawer-search">
            <Search className="icon" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
            />
            {(searchQuery || isSearching) && (
              <div className="search-controls" style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto' }}>
                {isSearching ? (
                  <span className="search-spinner" />
                ) : (
                  <button type="button" onClick={() => handleSearchChange('')} className="clear-btn" aria-label="Clear search" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}>
                    <X className="icon" style={{ width: '14px', height: '14px' }} />
                  </button>
                )}
              </div>
            )}
          </div>
          {/* Dropdown Suggestions */}
          {showSuggestions && searchQuery.trim() !== '' && (
            <div className="search-suggestions-dropdown mobile-dropdown">
              {renderSuggestions()}
            </div>
          )}
        </form>

        {/* Mobile Download Catalogue Quick Button */}
        <div style={{ padding: '0 16px 10px' }}>
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              handleOpenDownloadCatalogue('all');
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1.5px solid rgba(212, 175, 55, 0.5)',
              background: '#fdf8ed',
              color: '#0f2f2f',
              fontWeight: '700',
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            📥 Download Specification Catalogue (PDF)
          </button>
        </div>

        <div className="drawer-content">
          <button
            type="button"
            onClick={() => handleCategoryClick('all')}
            className={`drawer-all-btn ${selectedCategory === 'all' ? 'active' : ''}`}
          >
            <span>✨ All Categories &amp; Collections</span>
            <ArrowRight className="icon" />
          </button>

          <div className="drawer-accordion-list">
            {menuCategories.map((cat) => {
              const isExpanded = expandedMobileCategory === cat.id;
              return (
                <div key={cat.id} className="drawer-accordion-item">
                  <div
                    className={`drawer-accordion-trigger ${isExpanded ? 'expanded' : ''}`}
                    onClick={() => setExpandedMobileCategory(isExpanded ? null : cat.id)}
                  >
                    <div className="trigger-left">
                      <span className="cat-icon">{cat.icon}</span>
                      <span className="cat-title">{cat.title}</span>
                    </div>
                    <div className="trigger-right">
                      {cat.badge && <span className="cat-badge">{cat.badge}</span>}
                      <ChevronDown className={`chevron-icon ${isExpanded ? 'rotated' : ''}`} />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="drawer-subsections-list">
                      <button
                        type="button"
                        onClick={() => handleCategoryClick(cat.id)}
                        className="drawer-sub-all-btn"
                      >
                        All in {cat.shortTitle} →
                      </button>
                      {cat.subsections.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSubcategoryClick(cat.id, sub.id)}
                          className="drawer-sub-item-btn"
                        >
                          <span className="sub-title">{sub.title}</span>
                          <span className="sub-desc">{sub.description}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Store Location in mobile drawer */}
          <div style={{ padding: '16px', borderTop: '1px solid #e2e8f0', marginTop: '16px' }}>
            <a
              href={STORE_LOCATION_CONFIG.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.12) 0%, rgba(180, 83, 9, 0.08) 100%)',
                border: '1px solid rgba(212, 175, 55, 0.45)',
                color: '#92400e',
                textDecoration: 'none',
                fontWeight: '700',
                fontSize: '13px',
              }}
            >
              <MapPin style={{ width: '18px', height: '18px', color: '#dc2626', flexShrink: 0 }} />
              <div>
                <div style={{ color: '#0f172a', fontWeight: '800' }}>Store &amp; Workshop Location</div>
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>Bathinda, Punjab &bull; Open in Maps</div>
              </div>
            </a>
          </div>
        </div>
      </div>
      {isMobileMenuOpen && (
        <div className="drawer-backdrop" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      {/* DYNAMIC CHILD PAGE CONTENT */}
      <main>
        <Outlet
          context={{
            platformMode,
            setPlatformMode,
            searchQuery,
            setSearchQuery,
            selectedStyleFilter,
            setSelectedStyleFilter,
            selectedCategory,
            setSelectedCategory,
            selectedSubcategory,
            setSelectedSubcategory,
            handleCategoryClick,
            handleSubcategoryClick,
            cart,
            setCart,
            shortlist,
            currentUser,
            setCurrentUser,
            handleAddToCart,
            handleDecrementCart,
            handleRemoveFromCart,
            handleToggleShortlist,
            setSelectedProductDetail: handleSelectProductDetail,
            showToast,
            products,
            isLoadingProducts,
            refetchProducts,
            productsError,
            handleOpenDownloadCatalogue,
          }}
        />
      </main>

      {/* ==========================================
          FOOTER MODULE & NEWSLETTER SIGNUP
         ========================================== */}
      <footer className="footer">
        <div className="footer-container">

          {/* ==========================================
              ABOUT SHIV SHAKTI EVENTS MART & HERITAGE MODULE
             ========================================== */}
          <div className="footer-about-wrapper">
            <div className="about-main-content">
              <div className="about-badge-tag">
                <Sparkles size={14} className="tag-icon" />
                <span>DIRECT MANUFACTURER &bull; FULFILLED BY SHIV SHAKTI DYEING AND TENT WORKS</span>
              </div>
              <h3 className="about-heading">
                About Shiv Shakti Events Mart
              </h3>
              <p className="about-description">
                Shiv Shakti Events Mart (fulfilled by <strong>Shiv Shakti Dyeing and Tent Works</strong>) is Punjab&apos;s premier manufacturer, wholesale supplier, and event decorator based in Bathinda. With decades of trusted craftsmanship, we deliver turnkey infrastructure for <strong>royal weddings</strong>, sacred <strong>Gurudwara settings &amp; religious samagams</strong>, <strong>home marriage events</strong> (Haldi, Mehndi, Sangeet &amp; Jagran), and are an authorized <strong>supplier to the Indian Army</strong> and defense establishments. We supply premium Lycra cloth, custom curtains, non-woven fabrics, VIP carpets, turf mats, PVC sheets, banquet furniture, and fiber pots with direct factory reliability.
              </p>

              <div className="about-highlights-grid">
                <div className="highlight-card">
                  <div className="highlight-icon">
                    <Award size={18} />
                  </div>
                  <div className="highlight-text">
                    <h4>Weddings &amp; Grand Receptions</h4>
                    <p>Royal mandap staging, ceremonial stages, banquet furniture, entry walkways &amp; exquisite velvet drapery.</p>
                  </div>
                </div>

                <div className="highlight-card">
                  <div className="highlight-icon">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="highlight-text">
                    <h4>Gurudwara Settings &amp; Religious Events</h4>
                    <p>Sacred diwan setups, religious pandals, Palki Sahib backdrops, quiet &amp; jute mats, and weather-proof tents.</p>
                  </div>
                </div>

                <div className="highlight-card">
                  <div className="highlight-icon">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="highlight-text">
                    <h4>Indian Army &amp; Defense Supplier</h4>
                    <p>Trusted supplier of heavy-duty cantonment tents, durable tarpaulins, PVC sheets, floor mats &amp; defense infrastructure.</p>
                  </div>
                </div>

                <div className="highlight-card">
                  <div className="highlight-icon">
                    <Factory size={18} />
                  </div>
                  <div className="highlight-text">
                    <h4>Home Events for Marriages</h4>
                    <p>Tailored home setups for Haldi, Mehndi, Sangeet, Jagran, Kirtan, and intimate family gatherings.</p>
                  </div>
                </div>

                <div className="highlight-card">
                  <div className="highlight-icon">
                    <Truck size={18} />
                  </div>
                  <div className="highlight-text">
                    <h4>New Tent House Items &amp; Supplies</h4>
                    <p>Direct supply of Lycra cloth, non-woven, carpets, turf mats, PVC sheets, vertical blinds &amp; fiber pots.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="about-side-box">
              <div className="workshop-card">
                <div className="workshop-card-header">
                  <MapPin size={18} className="pin-icon" />
                  <h4>Central Works &amp; Store</h4>
                </div>
                
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(212, 175, 55, 0.15)',
                  border: '1px solid rgba(212, 175, 55, 0.35)',
                  color: '#d4af37',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Fulfilled By: Shiv Shakti Dyeing and Tent Works
                </div>

                <p className="workshop-address">
                  <strong>Location:</strong>{' '}
                  <a
                    href={STORE_LOCATION_CONFIG.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#d4af37', textDecoration: 'underline', textUnderlineOffset: '3px' }}
                    title="Open store location in Google Maps"
                  >
                    Bibi Wala Road, Near Durga Mandir, Bathinda, Punjab 151001 📍
                  </a>
                </p>

                <div className="workshop-timings" style={{ marginTop: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span className="timing-label">Store &amp; Workshop Hours</span>
                    <span style={{
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      letterSpacing: '0.4px'
                    }}>
                      SUNDAY CLOSED
                    </span>
                  </div>
                  <span className="timing-val">Mon &ndash; Sat: 9:00 AM &ndash; 7:00 PM (IST)</span>
                  <div style={{ marginTop: '6px', fontSize: '11px', color: '#cbd5e1' }}>
                    <strong>Contact Person:</strong> Parveen
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                    <strong>WhatsApp:</strong> 94174-17978 / 94631-04291
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                    <strong>Phone / Landline:</strong> 0164-2211543 &bull; <strong>Mob:</strong> 90565-17978
                  </div>

                  <div style={{
                    marginTop: '10px',
                    padding: '10px 12px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(212, 175, 55, 0.3)',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#cbd5e1',
                    lineHeight: '1.6'
                  }}>
                    <div style={{ fontWeight: 800, color: '#d4af37', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
                      Official Banking &amp; GST Credentials
                    </div>
                    <div><strong>GSTIN:</strong> <span style={{ fontFamily: 'monospace', color: '#ffffff', fontWeight: 800 }}>03ACLPK6023A1Z9</span></div>
                    <div><strong>Bank:</strong> Punjab National Bank (PNB)</div>
                    <div><strong>Account No:</strong> <span style={{ fontFamily: 'monospace', color: '#ffffff', fontWeight: 800 }}>6183002100000867</span></div>
                    <div><strong>IFSC Code:</strong> <span style={{ fontFamily: 'monospace', color: '#34d399', fontWeight: 800 }}>PUNB0618300</span></div>
                    <div><strong>UPI Number:</strong> <span style={{ fontFamily: 'monospace', color: '#34d399', fontWeight: 800 }}>9417417978</span> (9417417978@upi)</div>
                  </div>
                </div>

                <div className="workshop-actions">
                  <a
                    href="https://wa.me/919417417978?text=Hello%20Parveen%20ji%2C%20I%20am%20contacting%20you%20from%20Shiv%20Shakti%20Events%20Mart%20regarding%20tent%20and%20event%20infrastructure."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="factory-enquiry-btn"
                  >
                    <MessageSquare size={16} />
                    <span>WhatsApp: 94174-17978</span>
                  </a>
                  <a
                    href="https://wa.me/919463104291?text=Hello%20Parveen%20ji%2C%20I%20am%20contacting%20you%20from%20Shiv%20Shakti%20Events%20Mart%20regarding%20tent%20and%20event%20infrastructure."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="factory-enquiry-btn"
                    style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' }}
                  >
                    <MessageSquare size={16} />
                    <span>WhatsApp: 94631-04291</span>
                  </a>
                  <a
                    href="tel:+919417417978"
                    className="factory-call-btn"
                  >
                    <Phone size={15} />
                    <span>Call: 94174-17978 / 90565-17978</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Links Grid - 6 Main Categories */}
          <div className="footer-top">

            <div className="footer-brand">
              <Link
                to="/"
                className="brand-logo"
                style={{ textDecoration: 'none', display: 'block', color: 'inherit' }}
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubcategory('all');
                  setSearchQuery('');
                  setSelectedStyleFilter('All');
                }}
              >
                <div className="brand-header-lockup footer-brand-lockup">
                  <span className="brand-primary-name">Shiv Shakti Events Mart</span>
                  <span className="brand-circle-symbol">c/o</span>
                  <div className="brand-sub-unit">
                    <span className="parent-firm-title">Shiv Shakti</span>
                    <span className="parent-firm-dept">Dyeing &amp; Tent Works.</span>
                  </div>
                </div>
                <p className="logo-tagline" style={{ marginTop: '8px' }}>Bespoke Wedding &amp; Event Infrastructure</p>
              </Link>
              <p style={{ fontSize: '12px', color: '#b0b0b0', marginTop: '12px', lineHeight: '1.6' }}>
                Manufacturer &amp; supplier for weddings, Gurudwara settings, Indian Army requirements, religious events, home marriage functions, and tent house materials. Fulfilled by Shiv Shakti Dyeing and Tent Works, Bibi Wala Road, Near Durga Mandir, Bathinda (Pb.) &bull; GSTIN: <strong>03ACLPK6023A1Z9</strong> &bull; Bank: <strong>PNB A/C 6183002100000867</strong> (IFSC: PUNB0618300) &bull; UPI: <strong>9417417978</strong>.
              </p>
              <div className="social-links">
                <a href="tel:+919417417978" aria-label="Phone consultation: 94174-17978">
                  <Phone className="icon" />
                </a>
                <a href="https://wa.me/919417417978" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
                  <MessageSquare className="icon" />
                </a>
              </div>
            </div>

            {/* Wedding & Furniture Columns */}
            <div className="footer-section">
              <h4>Wedding &amp; Furniture</h4>
              <ul>
                <li><button type="button" onClick={() => handleSubcategoryClick('wedding', 'ceilings')}>Ceilings &amp; Canopies</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('wedding', 'mandaps')}>Mandaps</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('wedding', 'tents')}>Tents &amp; Shamianas</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('wedding', 'canopies')}>Canopies</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('wedding', 'table-covers')}>Table Covers</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('furniture', 'designer-chairs')}>Designer Chairs</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('furniture', 'plastic-chairs')}>Plastic Chairs</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('furniture', 'tables')}>Tables</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('furniture', 'sofas')}>Sofas &amp; Seating</button></li>
              </ul>
            </div>

            {/* Catering & Decor Columns */}
            <div className="footer-section">
              <h4>Catering &amp; Decor</h4>
              <ul>
                <li><button type="button" onClick={() => handleSubcategoryClick('catering', 'crockery')}>Brass &amp; Silver Crockery</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('catering', 'serving-items')}>Chafing Dishes</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('catering', 'buffet-counters')}>Buffet Counters</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('decor', 'artificial-flowers')}>Artificial Flowers</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('decor', 'panels')}>Jali &amp; Mirror Panels</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('decor', 'lighting')}>Ambient Lighting</button></li>
              </ul>
            </div>

            {/* Essentials & Custom Columns */}
            <div className="footer-section">
              <h4>Essentials &amp; Custom</h4>
              <ul>
                <li><button type="button" onClick={() => handleSubcategoryClick('event-essentials', 'coolers')}>Mist Coolers</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('event-essentials', 'fans')}>Industrial Fans</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('event-essentials', 'carpets')}>Red VIP Carpets</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('custom-manufacturing', 'custom-tents')}>Custom Tents</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('custom-manufacturing', 'custom-counters')}>Custom Counters</button></li>
                <li><button type="button" onClick={() => handleSubcategoryClick('custom-manufacturing', 'custom-decor')}>Custom Décor</button></li>
              </ul>
            </div>

          </div>

          {/* Bottom Copyright Block */}
          <div className="footer-bottom" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p>© 2026 Shiv Shakti Events Mart. All Rights Reserved. Crafted for royal celebrations.</p>
            <Link
              to="/admin"
              style={{
                color: '#d4af37',
                textDecoration: 'none',
                fontSize: '0.8rem',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(212, 175, 55, 0.1)',
                padding: '5px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(212, 175, 55, 0.3)',
                transition: 'all 0.2s ease',
              }}
            >
              ⚙ Admin Cockpit →
            </Link>
          </div>

        </div>
      </footer>

      {/* ==========================================
          SLIDE-OVER DRAWERS & MODALS
         ========================================== */}

      {/* 1. SHORTLIST / FAVORITES DRAWER */}
      <ShortlistDrawer
        isOpen={isShortlistOpen}
        onClose={() => setIsShortlistOpen(false)}
        shortlist={shortlist}
        products={products}
        onToggleShortlist={handleToggleShortlist}
      />

      {/* 2. BOOKINGS & CART DRAWER */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onDecrement={handleDecrementCart}
        onIncrement={(item, type) => handleAddToCart(item, type)}
        onRemove={handleRemoveFromCart}
        onCheckout={() => navigate('/checkout')}
      />

      {/* 3. PRODUCT QUICK VIEW MODAL */}
      <ProductDetailModal
        product={selectedProductDetail}
        onClose={() => setSelectedProductDetail(null)}
        cartQuantity={cart.find((i) => i.id === selectedProductDetail?.id)?.quantity || 0}
        onAddToCart={(item, customArea) => handleAddToCart(item, platformMode, customArea)}
        onDecrementCart={handleDecrementCart}
      />

      {/* 4. FIXED BOTTOM-RIGHT ACTION DOCK (Contact Us, Enquire At, Book Now) */}
      <FloatingActionDock
        cart={cart}
        products={products}
        onOpenCart={() => setIsCartOpen(true)}
        showToast={showToast}
        onNavigate={(path) => navigate(path)}
      />

      {/* 5. DOWNLOAD SPECIFICATION CATALOGUE MODAL (PDF Specifications, Zero Pricing) */}
      <CatalogueDownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        initialCategory={downloadInitialCategory}
        categories={menuCategories}
        products={products}
        showToast={showToast}
      />

      {/* 6. FLOATING RECENTLY VIEWED HISTORY PILL & QUICK ACCESS DRAWER (Bottom-Left) */}
      <RecentlyViewedPill
        onSelectProduct={handleSelectProductDetail}
      />

    </div>
  );
}
