import FeatureGrid from './FeatureGrid'
import HeroHeadline from './HeroHeadline'
import ParticleField from './ParticleField'
import TransformStrip from './TransformStrip'
import LogoMark from '../layout/LogoMark'

/** The backend serves the policy pages next to the API (…/legal/…). */
const LEGAL_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(/\/api\/v1\/?$/, '')

/** Left half: dark animated brand panel. The canvas sits directly under .nl-left, which tracks the pointer. */
export default function BrandPanel() {
  return (
    <section className="nl-left">
      <ParticleField />
      <div className="nl-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="nl-grid" aria-hidden="true" />

      <div className="nl-content">
        <div className="nl-brand">
          <LogoMark className="nl-brand-mark" size={48} />
          <span className="nl-brand-text">
            <b className="nl-brand-name">Nex<b>Lingo</b></b>
            <span className="nl-brand-sub">Nền tảng học tiếng Anh thông minh</span>
          </span>
        </div>

        <HeroHeadline />
        <TransformStrip />
        <FeatureGrid />

        <div className="nl-foot">
          <a className="nl-foot-link" href={`${LEGAL_BASE}/legal/privacy-policy.html`} target="_blank" rel="noopener noreferrer">
            Chính sách quyền riêng tư
          </a>
          <a className="nl-foot-link" href={`${LEGAL_BASE}/legal/terms-of-service.html`} target="_blank" rel="noopener noreferrer">
            Điều khoản sử dụng
          </a>
          <a className="nl-foot-link" href={`${LEGAL_BASE}/legal/support.html`} target="_blank" rel="noopener noreferrer">Hỗ trợ</a>
          <span className="nl-foot-copy">© 2026 NexLingo</span>
        </div>
      </div>
    </section>
  )
}
