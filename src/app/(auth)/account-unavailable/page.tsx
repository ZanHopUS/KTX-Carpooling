import {signOutAction} from '../actions';
export default function AccountUnavailable(){return <main className="mx-auto my-16 max-w-lg space-y-5 px-5"><h1 className="text-2xl font-bold">Tài khoản đang bị khóa</h1><p>Vui lòng liên hệ đơn vị quản trị để kiểm tra trạng thái tài khoản.</p><form action={signOutAction}><button className="btn btn-primary">Đăng xuất</button></form></main>;}
