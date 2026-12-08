import Link from 'next/link';
import Image from 'next/image';
import Icon, { type IconName } from '@/components/Icon';

const benefits: { icon: IconName; title: string; text: string }[] = [
  { icon: 'route', title: 'Đúng tuyến, đúng lịch', text: 'Tìm bạn đồng hành theo trường, cơ sở và khung giờ đi học của bạn.' },
  { icon: 'shield', title: 'Kết nối có xác minh', text: 'Hồ sơ thẻ KTX được quản trị viên kiểm tra trước khi ghép chuyến.' },
  { icon: 'chat', title: 'Trao đổi dễ dàng', text: 'Nhắn tin trong chuyến, thống nhất điểm đón và theo dõi hành trình.' },
];
export default function HomePage() {
  return <div className="landing">
    <header className="landing-header"><div className="landing-container flex items-center justify-between gap-4">
      <Link href="/" className="brand"><Image src="/Logo.png" alt="" width={44} height={44} priority /><span>KTX Carpooling<small>CÙNG TUYẾN · CÙNG ĐI</small></span></Link>
      <nav aria-label="Điều hướng trang chủ" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"><a href="#how-it-works">Cách hoạt động</a><a href="#why-us">Vì sao chọn chúng tôi</a><Link href="/help">Hướng dẫn</Link></nav>
      <Link href="/login" className="btn btn-secondary">Đăng nhập <Icon name="arrow" size={16} /></Link>
    </div></header>
    <main>
      <section className="landing-hero landing-container">
        <div className="hero-copy"><span className="hero-label"><span /> DÀNH CHO SINH VIÊN KTX ĐHQG-HCM</span><h1>Chung một tuyến.<br /><span>Vui hơn mỗi ngày.</span></h1><p>Đi học cùng bạn đồng hành, chia sẻ chi phí và thêm những kết nối mới. Bắt đầu từ KTX Khu A & Khu B, đến giảng đường của bạn.</p><div className="flex flex-wrap gap-3"><Link href="/trips" className="btn btn-primary btn-lg">Tìm chuyến đi <Icon name="arrow" size={18} /></Link><Link href="/trips/create" className="btn btn-secondary btn-lg"><Icon name="plus" size={18} /> Đăng chuyến</Link></div><div className="hero-note"><Icon name="shield" size={18} /><span>Xác minh thẻ KTX · Giá chuyến hiển thị rõ ràng</span></div></div>
        <div className="hero-visual"><div className="hero-image"><Image src="/Anhbia.png" alt="Sinh viên đồng hành trên đường đến trường" fill priority sizes="(max-width: 767px) 100vw, 50vw" className="object-cover" /></div><div className="hero-image-caption"><span className="hero-label">MỘT HÀNH TRÌNH, THÊM KẾT NỐI</span><span>Từ ký túc xá, cùng nhau đến trường.</span></div><div className="hero-floating"><span className="icon-tile"><Icon name="route" size={23} /></span><div><strong>KTX → Giảng đường</strong><span>Cùng tuyến đường. Cùng nhịp sống.</span></div></div></div>
      </section>
      <section id="why-us" className="landing-container benefits-grid">{benefits.map((item, index) => <article key={item.title}><div className="flex justify-between items-center"><span className="icon-tile"><Icon name={item.icon} size={24} /></span><span className="text-xs font-medium text-slate-400">0{index + 1}</span></div><h2>{item.title}</h2><p>{item.text}</p></article>)}</section>
      <section id="how-it-works" className="steps-section landing-container"><div><span className="eyebrow">THẬT DỄ ĐỂ BẮT ĐẦU</span><h2>Chuyến đi tiếp theo,<br />chỉ vài bước đơn giản.</h2><p>Tìm người cùng tuyến để mỗi buổi đến trường nhẹ nhàng hơn.</p><Link href="/register" className="text-blue-700 font-semibold inline-flex items-center gap-2 mt-6">Tạo tài khoản <Icon name="arrow" size={18} /></Link></div><ol>{[{ title: 'Tạo hồ sơ của bạn', text: 'Đăng ký tài khoản sinh viên và gửi thẻ KTX để xác minh.' }, { title: 'Chọn cách bạn muốn đi', text: 'Tìm chuyến phù hợp với lịch học, hoặc đăng chuyến nếu bạn có xe.' }, { title: 'Kết nối và lên đường', text: 'Gửi yêu cầu, nhận xác nhận và trao đổi điểm đón trong cuộc trò chuyện.' }].map((step, i) => <li key={step.title}><span>0{i + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol></section>
      <section className="landing-container"><div className="landing-cta"><div><span className="eyebrow">HẸN NHAU TRÊN CHUYẾN ĐI TỚI</span><h2>Sẵn sàng tìm bạn đồng hành?</h2><p>Một chỗ ngồi còn trống, một kết nối mới đang chờ.</p></div><Link href="/register" className="btn btn-lg">Bắt đầu ngay <Icon name="arrow" size={18} /></Link></div></section>
    </main>
    <footer className="landing-container landing-footer"><div><strong>KTX Carpooling</strong><p>Kết nối sinh viên. Chia sẻ hành trình.</p></div><nav aria-label="Thông tin website"><Link href="/help">Hướng dẫn</Link><Link href="/privacy">Quyền riêng tư</Link><Link href="/reports">Báo cáo</Link></nav><span>© {new Date().getFullYear()} KTX Carpooling</span></footer>
  </div>;
}
