import { useState } from 'react'
import HomeScreen from './screens/HomeScreen'
import MarketplaceScreen from './screens/MarketplaceScreen'
import DashboardScreen from './screens/DashboardScreen'
import ProductDetailScreen from './screens/ProductDetailScreen'
import ChatScreen from './screens/ChatScreen'
import CaptureScreen from './screens/CaptureScreen'
import CartScreen from './screens/CartScreen'
import OrderNotificationScreen from './screens/OrderNotificationScreen'
import ModeSelectScreen from './screens/ModeSelectScreen'
import ClientProfileScreen from './screens/ClientProfileScreen'
import AuthScreen from './screens/AuthScreen'
import AdminScreen from './screens/AdminScreen'
import BottomNav from './components/BottomNav'
import { LangProvider, useLang } from './contexts/LangContext'
import { CartProvider } from './contexts/CartContext'
import { AuthProvider, useAuth } from './contexts/AuthContext'

function AppInner() {
  const { lang } = useLang()
  const { isAuthenticated, user, logout } = useAuth()
  const [userMode, setUserMode]           = useState(null)
  const [pendingMode, setPendingMode]     = useState(null)  // mode waiting for auth
  const [adminMode, setAdminMode]         = useState(false) // admin login or dashboard
  const [screen, setScreen]               = useState('home')
  const [prevScreen, setPrevScreen]       = useState('home')
  const [visible, setVisible]             = useState(true)
  const [notification, setNotification]   = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)

  const navigate = (to) => {
    if (to === screen) return
    setVisible(false)
    setTimeout(() => {
      setPrevScreen(screen)
      setScreen(to)
      setVisible(true)
    }, 150)
  }

  const selectMode = (mode) => {
    if (!isAuthenticated) {
      setPendingMode(mode)
      return
    }
    enterMode(mode)
  }

  const enterMode = (mode) => {
    setUserMode(mode)
    const initial = mode === 'coop' ? 'dashboard' : 'home'
    setScreen(initial)
    setPrevScreen(initial)
    setVisible(true)
  }

  const handleAuthSuccess = (authedUser) => {
    const mode = pendingMode || authedUser.type
    setPendingMode(null)
    enterMode(mode)
  }

  const resetMode = () => {
    setUserMode(null)
    setPendingMode(null)
    setAdminMode(false)
    setScreen('home')
    setPrevScreen('home')
    logout()
  }

  const handleAdminAuthSuccess = (authedUser) => {
    if (authedUser.type === 'admin') setAdminMode(true)
  }

  const handleProductClick = (product) => {
    setSelectedProduct(product)
    navigate('product')
  }

  const handleFAB     = () => navigate('capture')
  const showNotification  = (order) => setNotification(order)
  const confirmNotification = () => { setNotification(null); navigate('dashboard') }

  const noNavScreens  = ['product', 'capture', 'cart']
  const hiddenScroll  = ['chat', 'capture']
  const showBottomNav = userMode !== null && !noNavScreens.includes(screen)

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      style={{ position: 'fixed', inset: 0, background: 'var(--bg-deep)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <div style={{ position: 'relative', width: '100%', maxWidth: '430px', height: '100%', background: 'var(--bg-deep)', overflow: 'hidden', boxShadow: '0 0 80px rgba(212,105,42,0.08)' }}>

        {/* Mode selection */}
        {!userMode && !pendingMode && !adminMode && (
          <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
            <ModeSelectScreen
              onSelectMode={selectMode}
              onAdminAccess={() => setPendingMode('admin')}
            />
          </div>
        )}

        {/* Auth screen — shown after mode is chosen but user not logged in */}
        {!userMode && !adminMode && pendingMode && (
          <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
            <AuthScreen
              mode={pendingMode === 'admin' ? 'admin' : pendingMode}
              onSuccess={pendingMode === 'admin' ? handleAdminAuthSuccess : handleAuthSuccess}
              onBack={() => setPendingMode(null)}
            />
          </div>
        )}

        {/* Admin dashboard */}
        {adminMode && (
          <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
            <AdminScreen onLogout={resetMode} />
          </div>
        )}

        {/* Screen content */}
        {userMode && (
          <div style={{ position: 'absolute', inset: 0, bottom: showBottomNav ? '72px' : 0, overflowY: hiddenScroll.includes(screen) ? 'hidden' : 'auto', overflowX: 'hidden', opacity: visible ? 1 : 0, transition: 'opacity 150ms ease' }}>
            {screen === 'home'      && <HomeScreen onProductClick={handleProductClick} onSwitchMode={() => selectMode('coop')} />}
            {screen === 'market'    && <MarketplaceScreen onProductClick={handleProductClick} />}
            {screen === 'cart'      && <CartScreen onBack={() => navigate(prevScreen || 'market')} />}
            {screen === 'profile'   && <ClientProfileScreen onSwitchMode={() => selectMode('coop')} />}
            {screen === 'dashboard' && <DashboardScreen onShowNotification={showNotification} onCapture={() => navigate('capture')} onSwitchMode={resetMode} />}
            {screen === 'product'   && <ProductDetailScreen product={selectedProduct} onBack={() => navigate(prevScreen || (userMode === 'coop' ? 'dashboard' : 'market'))} />}
            {screen === 'chat'      && <ChatScreen mode={userMode} />}
            {screen === 'capture'   && <CaptureScreen onClose={() => navigate(prevScreen || 'dashboard')} />}
          </div>
        )}

        {/* Bottom navigation */}
        {showBottomNav && (
          <BottomNav active={screen} onNavigate={navigate} onFAB={handleFAB} mode={userMode} />
        )}

        {/* Order notification overlay */}
        {notification && (
          <OrderNotificationScreen order={notification} onConfirm={confirmNotification} onDismiss={() => setNotification(null)} />
        )}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <CartProvider>
          <AppInner />
        </CartProvider>
      </AuthProvider>
    </LangProvider>
  )
}
