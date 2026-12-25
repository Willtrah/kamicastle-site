// Playlist radio thème principal (Nova5, 2026-12-23) : Joanna change de musique comme elle veut.
export const PISTES_RADIO = [
  { titre: 'Judas — Lady Gaga (instrumental)', fichier: 'audio/radio/Lady_Gaga_Judas_Official_Instrumental.opus' },
  { titre: 'Bad Romance — orchestre épique', fichier: 'audio/radio/Lady_Gaga_Bad_Romance_Epic_Orchestra.opus' },
  { titre: 'Viva La Vida — orchestre épique', fichier: 'audio/radio/Coldplay_Viva_La_Vida_Epic_Orchestra_2019.opus' },
  { titre: 'Destiny — Medieval 2', fichier: 'audio/radio/Medieval_2_Total_War_Soundtrack_Destiny.opus' },
  { titre: 'They Fought As Legends', fichier: 'audio/radio/Wondrous_Battle_Music_They_Fought_As_Legends.opus' },
  { titre: 'The Battle is to the Strong', fichier: 'audio/radio/The_Battle_is_to_the_Strong.opus' },
  { titre: 'Pirates des Caraïbes', fichier: 'audio/radio/Pirates_des_Cara_bes_Musique_compl_te.opus' },
] as const;
export function pisteSuivante(actuelle: number): number {
  return (actuelle + 1) % PISTES_RADIO.length;
}
export function pistePrecedente(actuelle: number): number {
  return actuelle <= 0 ? PISTES_RADIO.length - 1 : actuelle - 1;
}
export function formatTempsRadio(secondes: number): string {
  if (!Number.isFinite(secondes) || secondes < 0) return '0:00';
  const total = Math.floor(secondes);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
// Coupure franche (bug Nova5 2026-12-24 : radio impossible à couper) :
// pause, retour au début, plus d'enchaînement automatique. L'appelant repasse l'état à -1.
export function couperRadio(audio: Pick<HTMLAudioElement, 'pause' | 'currentTime' | 'onended'> | null): void {
  if (!audio) return;
  audio.pause();
  audio.currentTime = 0;
  audio.onended = null;
}
