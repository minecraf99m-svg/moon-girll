import w01 from '../assets/wallpapers/moon-01.png';
import w02 from '../assets/wallpapers/moon-02.png';
import w03 from '../assets/wallpapers/moon-03.png';
import w04 from '../assets/wallpapers/moon-04.png';
import w05 from '../assets/wallpapers/moon-05.png';
import w06 from '../assets/wallpapers/moon-06.png';
import w07 from '../assets/wallpapers/moon-07.png';
import w08 from '../assets/wallpapers/moon-08.png';
import w09 from '../assets/wallpapers/moon-09.png';
import w10 from '../assets/wallpapers/moon-10.png';
import w11 from '../assets/wallpapers/moon-11.png';
import w12 from '../assets/wallpapers/moon-12.png';
import w13 from '../assets/wallpapers/moon-13.png';
import w14 from '../assets/wallpapers/moon-14.png';
import w15 from '../assets/wallpapers/moon-15.png';
import w16 from '../assets/wallpapers/moon-16.png';
import w17 from '../assets/wallpapers/moon-17.png';
import w18 from '../assets/wallpapers/moon-18.png';
import w19 from '../assets/wallpapers/moon-19.png';
import w20 from '../assets/wallpapers/moon-20.png';
import w21 from '../assets/wallpapers/moon-21.png';
import w22 from '../assets/wallpapers/moon-22.png';

export type Wallpaper = { id: string; name: string; src: string };
/** ۲۲ والپیپر اختصاصی، ساخته‌شده برای دختر ماه 🌙 */
export const WALLPAPERS: Wallpaper[] = [
  { id: 'moon-01', name: 'کهکشان مهتاب', src: w01 },
  { id: 'moon-02', name: 'دریاچهٔ ماه', src: w02 },
  { id: 'moon-03', name: 'کتابخانهٔ شناور', src: w03 },
  { id: 'moon-04', name: 'ماه خندان', src: w04 },
  { id: 'moon-05', name: 'شکوفه‌های ماه', src: w05 },
  { id: 'moon-06', name: 'نهنگ ستاره‌ها', src: w06 },
  { id: 'moon-07', name: 'بالن رویاها', src: w07 },
  { id: 'moon-08', name: 'پنجرهٔ مهتاب', src: w08 },
  { id: 'moon-09', name: 'مزرعهٔ ستاره', src: w09 },
  { id: 'moon-10', name: 'ماهیگیر ستاره', src: w10 },
  { id: 'moon-11', name: 'قصر ماه', src: w11 },
  { id: 'moon-12', name: 'قایق کاغذی', src: w12 },
  { id: 'moon-13', name: 'گوشهٔ مطالعه', src: w13 },
  { id: 'moon-14', name: 'گربهٔ بنفش', src: w14 },
  { id: 'moon-15', name: 'حباب کهکشان', src: w15 },
  { id: 'moon-16', name: 'باغ مهتاب', src: w16 },
  { id: 'moon-17', name: 'چرخ‌وفلک ماه', src: w17 },
  { id: 'moon-18', name: 'مدوزای ستاره', src: w18 },
  { id: 'moon-19', name: 'شفق قطبی', src: w19 },
  { id: 'moon-20', name: 'تاب ماه', src: w20 },
  { id: 'moon-21', name: 'نُت‌های ستاره', src: w21 },
  { id: 'moon-22', name: 'پل فانوس', src: w22 },
];
export const findWallpaper = (id: string) => WALLPAPERS.find(w => w.id === id) || null;
