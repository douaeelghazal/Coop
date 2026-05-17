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
import BottomNav from './components/BottomNav'
import { LangProvider, useLang } from './contexts/LangContext'
import { CartProvider } from './contexts/CartContext'

function AppInner() {
  const { lang } = useLang()
  const [userMode, setUserMode]           = useState(null)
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
    setUserMode(mode)
    const initial = mode === 'coop' ? 'dashboard' : 'home'
    setScreen(initial)
    setPrevScreen(initial)
    setVisible(true)
  }

  const resetMode = () => {
    setUserMode(null)
    setScreen('home')
    setPrevScreen('home')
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
        {!userMode && (
          <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
            <ModeSelectScreen onSelectMode={selectMode} />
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
      <CartProvider>
        <AppInner />
      </CartProvider>
    </LangProvider>
  )
}
