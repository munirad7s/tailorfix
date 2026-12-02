import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { AccountHome, OrdersPage } from './pages/Account'
import { OrderDetail } from './pages/OrderDetail'
import { ReturnsPage } from './pages/Returns'
import { ImpactPage } from './pages/Impact'
import { ReturnFlow } from './pages/ReturnFlow'
import { FixProvider } from './pages/fix/context'
import { FixPick } from './pages/fix/FixPick'
import { FixWhat } from './pages/fix/FixWhat'
import { FixHow } from './pages/fix/FixHow'
import { FixDiy } from './pages/fix/FixDiy'
import { FixBook } from './pages/fix/FixBook'
import { FixDone } from './pages/fix/FixDone'
import { FixVideo, FixVideos } from './pages/fix/FixVideos'
import { FixGuide } from './pages/fix/FixGuide'

const FixPlaces = lazy(() => import('./pages/fix/FixPlaces').then((m) => ({ default: m.FixPlaces })))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <FixProvider>
      <ScrollToTop />
      <Header />
      <Suspense fallback={<div className="flow" />}>
      <Routes>
        <Route path="/" element={<Navigate to="/myaccount/orders" replace />} />
        <Route path="/myaccount" element={<AccountHome />} />
        <Route path="/myaccount/orders" element={<OrdersPage />} />
        <Route path="/myaccount/orders/:orderId" element={<OrderDetail />} />
        <Route path="/myaccount/returns" element={<ReturnsPage />} />
        <Route path="/myaccount/impact" element={<ImpactPage />} />
        <Route path="/returns" element={<ReturnFlow />} />
        <Route path="/returns/:orderId" element={<ReturnFlow />} />
        <Route path="/fix" element={<FixPick />} />
        <Route path="/fix/:itemId" element={<FixWhat />} />
        <Route path="/fix/:itemId/how" element={<FixHow />} />
        <Route path="/fix/:itemId/tailor" element={<FixPlaces mode="tailor" />} />
        <Route path="/fix/:itemId/diy" element={<FixDiy />} />
        <Route path="/fix/:itemId/diy/repair" element={<FixPlaces mode="repair" />} />
        <Route path="/fix/:itemId/diy/class" element={<FixPlaces mode="class" />} />
        <Route path="/fix/:itemId/videos" element={<FixVideos />} />
        <Route path="/fix/:itemId/video/:guideId" element={<FixVideo />} />
        <Route path="/fix/:itemId/guide" element={<FixGuide />} />
        <Route path="/fix/:itemId/book/:placeId" element={<FixBook />} />
        <Route path="/fix/:itemId/done/:bookingId" element={<FixDone />} />
        <Route path="*" element={<Navigate to="/myaccount/orders" replace />} />
      </Routes>
      </Suspense>
      <Footer />
    </FixProvider>
  )
}
