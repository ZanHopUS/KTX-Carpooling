'use client';
import Link from 'next/link';
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){return <main className="mx-auto my-16 max-w-lg space-y-5 px-5"><h1 className="text-2xl font-bold">Không tải được dữ liệu</h1><p role="alert">Kết nối hoặc dịch vụ đang gặp sự cố. Vui lòng thử lại sau.</p><button className="btn btn-primary" onClick={reset}>Thử lại</button><Link className="btn btn-secondary" href="/">Về trang chủ</Link></main>;}
