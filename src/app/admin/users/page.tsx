import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import {manageAccount} from '../actions';
export default async function UsersPage(){
  const {supabase}=await requireSession({admin:true});
  const {data,error}=await supabase.from('profiles').select('id,full_name,email,role,account_status,verification_status').order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Không tải được người dùng.');
  return <PageShell title="Quản lý người dùng" description="100 tài khoản mới nhất. Mọi thay đổi trạng thái đều được ghi nhật ký.">{!data?.length&&<Empty>Chưa có tài khoản.</Empty>}{data?.map(p=><Card key={p.id}><h2 className="font-bold">{p.full_name}</h2><p className="text-sm">{p.email} · {p.account_status} · {p.verification_status}</p>{p.role!=='admin'&&<ActionForm action={manageAccount} label="Cập nhật tài khoản"><input type="hidden" name="userId" value={p.id}/><label className="field-label">Trạng thái<select className="field" name="status" defaultValue={p.account_status==='suspended'?'suspended':'active'}><option value="active">Hoạt động</option><option value="suspended">Tạm khóa</option></select></label><label className="field-label">Lý do<textarea className="field" name="note" required minLength={5} maxLength={1000}/></label></ActionForm>}</Card>)}</PageShell>;
}
