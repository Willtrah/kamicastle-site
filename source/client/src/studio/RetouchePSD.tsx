import { useSessionPSD } from './SessionPSD';

export default function RetouchePSD() {
  const { ouverte, ouvrir } = useSessionPSD();
  return <section className="retouche-psd" aria-labelledby="retouche-psd-titre">
    <header><p className="retouche-psd-repere">Images et références</p><h2 id="retouche-psd-titre">Tes calques, dans l’atelier.</h2>
      <p>Prépare un personnage, retouche une référence ou compose tes poses dans Photopea, un éditeur compatible PSD.</p></header>
    <div className="retouche-psd-accueil">
      <div className="retouche-psd-calques" aria-hidden="true"><span /><span /><span /></div>
      <div><h3>Un espace de retouche avec calques et masques</h3>
        <p>Photopea est un service externe, chargé seulement quand tu l’ouvres. Ouvre un fichier autorisé, puis utilise « Fichier → Enregistrer en PSD » pour conserver ses calques.</p>
        <p>La version gratuite peut afficher des publicités. Le site ne lui transmet pas automatiquement tes œuvres, ta clé de chambre ou tes échanges avec Super Kami.</p>
        <button type="button" className="btn primary" onClick={ouvrir}>{ouverte ? 'Retrouver ma session Photopea' : 'Ouvrir Photopea dans l’atelier'}</button>
        <p>Tu peux réduire la session et naviguer dans le site : l’éditeur reste ouvert. Verrouiller la chambre ferme la session.</p>
      </div>
    </div>
    <p className="retouche-psd-liens"><a href="https://www.photopea.com/" target="_blank" rel="noopener noreferrer">Ouvrir dans un onglet séparé</a>
      <a href="https://www.photopea.com/learn/opening-saving" target="_blank" rel="noopener noreferrer">Ouvrir et enregistrer un document</a>
      <a href="https://www.photopea.com/privacy.html" target="_blank" rel="noopener noreferrer">Confidentialité de Photopea</a></p>
  </section>;
}
