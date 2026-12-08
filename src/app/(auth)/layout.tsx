import Link from 'next/link';
import Icon from '@/components/Icon';
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="auth-layout"><aside className="auth-story"><Link href="/" className="brand text-white"><Icon name="route" size={30} /><span>KTX Carpooling<small>ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH</small></span></Link><div><span className="eyebrow">MỖI NGÀY ĐẾN TRƯỜNG</span><h2>Cùng một tuyến.<br />Thêm một người bạn.</h2><p>Kết nối sinh viên KTX Khu A & Khu B, chia sẻ chuyến đi và bắt đầu ngày mới cùng nhau.</p><div className="auth-route"><span>Ký túc xá</span><Icon name="route" /><span>Giảng đường</span></div></div><p className="text-xs opacity-70">Chia sẻ hành trình. Gắn kết cộng đồng sinh viên.</p></aside><div className="auth-content">{children}</div></div>;
}
