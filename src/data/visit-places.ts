export type VisitPlace = { id: string; name: string; governorate: string; area: string; destination: string; aliases?: string[]; source: string; category: "آل البيت" | "الأولياء" };
const awqaf = "https://awkafonline.gov.eg/about/mosques";
export const visitPlaces: VisitPlace[] = [
  { id: "hussein", name: "مسجد الإمام الحسين", governorate: "القاهرة", area: "الجمالية", destination: "مسجد الإمام الحسين، الجمالية، القاهرة، مصر", source: awqaf, category: "آل البيت" },
  { id: "zainab", name: "مسجد السيدة زينب", governorate: "القاهرة", area: "السيدة زينب", destination: "مسجد السيدة زينب، القاهرة، مصر", source: awqaf + "/50", category: "آل البيت" },
  { id: "nafisa", name: "مسجد السيدة نفيسة", governorate: "القاهرة", area: "الخليفة", destination: "مسجد السيدة نفيسة، القاهرة، مصر", source: awqaf + "/192", category: "آل البيت" },
  { id: "huriyya", name: "مسجد السيدة حورية", governorate: "بني سويف", area: "شارع أحمد عرابي (البحر)", destination: "مسجد السيدة حورية، شارع أحمد عرابي، بني سويف، مصر", aliases: ["السيدة حرية", "زينب الحسينية"], source: awqaf + "/65", category: "آل البيت" },
  { id: "badawi", name: "مسجد السيد أحمد البدوي", governorate: "الغربية", area: "طنطا", destination: "مسجد السيد البدوي، طنطا، الغربية، مصر", source: awqaf + "/86", category: "الأولياء" },
];
