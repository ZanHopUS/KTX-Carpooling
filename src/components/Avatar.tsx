/** A neutral identity mark that never implies the user's actual appearance. */
export default function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toLocaleUpperCase('vi') || 'SV';
  const tone = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
  return <span className={`avatar avatar-tone-${tone}`} style={{ width: size, height: size, fontSize: Math.round(size * .31) }} role="img" aria-label={'Đại diện của ' + (name || 'sinh viên')}><span>{initials}</span></span>;
}
