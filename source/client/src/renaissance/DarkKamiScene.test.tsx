// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DarkKamiScene } from './DarkKamiScene';
import {
  reinitialiserMoteurDarkKami,
  verifierManifestLocal,
  type OptionsGenerationDarkLocale,
  type ResultatGenerationDarkLocale,
} from './dark-kami-llm';
import { hashNoyauBase } from '../../../shared/renaissance/noyau-dark-kami';
import { setStudioSoundEnabled } from '../utils/sound';
import { urisPreferees } from '../utils/voix-kami';
import { viderSession } from '../../../shared/renaissance/session-dark-kami';
import { CATALOGUE_SYNTHETIQUE_ANALYSE } from '../../../distillation/catalogue-synthetique';

function creerDiffere<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>(r => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('DarkKamiScene · Câblage mobile-first, anti-double-envoi, muet, session & secours explicite', () => {
  const speakSpy = vi.fn();
  const cancelSpy = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    viderSession();
    setStudioSoundEnabled(true);
    speakSpy.mockReset();
    cancelSpy.mockReset();

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: speakSpy,
        cancel: cancelSpy,
        getVoices: () => [
          {
            name: 'Google français',
            lang: 'fr-FR',
            voiceURI: 'fr-local-1',
            localService: true,
            default: true,
          },
        ],
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    if (typeof window.SpeechSynthesisUtterance === 'undefined') {
      // @ts-expect-error minimal jsdom shim
      window.SpeechSynthesisUtterance = class {
        text: string;
        lang = 'fr-FR';
        rate = 1;
        pitch = 1;
        volume = 1;
        voice: SpeechSynthesisVoice | null = null;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(t: string) {
          this.text = t;
        }
      };
    }
  });

  afterEach(() => {
    cleanup();
    setStudioSoundEnabled(true);
  });

  it('démarre au 1er message libre sans survol, affiche la question 1 seule fois et bloque le double-envoi', async () => {
    const diff = creerDiffere<ResultatGenerationDarkLocale>();
    const genererMock = vi.fn<(opts: OptionsGenerationDarkLocale) => Promise<ResultatGenerationDarkLocale>>(
      () => diff.promise,
    );

    render(<DarkKamiScene offres={[]} genererLocal={genererMock} />);

    const champ = screen.getByLabelText('Parler à Dark Kami');
    const bouton = screen.getByRole('button', { name: 'Envoyer' });

    fireEvent.change(champ, { target: { value: 'Yo Dark Kami, ça va ?' } });
    fireEvent.click(bouton);
    // Double clic / double submit immédiat pendant la génération
    fireEvent.submit(champ.closest('form')!);

    expect(genererMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Yo Dark Kami, ça va ?')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Envoi…' }).hasAttribute('disabled')).toBe(true);

    diff.resolve({
      ok: true,
      source: 'onnx-local',
      humeur: 'clin',
      texte: 'Tch. Je veille, c’est tout.',
      brut: '[humeur:clin] Tch. Je veille, c’est tout.',
      premierMotMs: 120,
      dureeTotaleMs: 340,
      tempsChargementMs: 500,
      peripherique: 'wasm',
      manifest: {
        schema_version: 1,
        model_id: 'dark-kami-q4f16',
        base_model: 'Qwen/Qwen2.5-0.5B-Instruct',
        dtype: 'q4f16',
        training_mode: 'smoke-cpu',
        noyau_version: 'dark-kami-noyau-v1',
        noyau_sha256: 'abc',
        onnx_file: 'onnx/model_q4f16.onnx',
        external_data_file: 'onnx/model_q4f16.onnx_data',
        use_external_data_format: true,
        onnx_bytes: 100,
        external_data_bytes: 200,
        total_bytes: 300,
        total_mib: 0.01,
      },
    });

    await waitFor(() => {
      expect(screen.getByText('Tch. Je veille, c’est tout.')).toBeTruthy();
    });
    expect(screen.getAllByText('Yo Dark Kami, ça va ?')).toHaveLength(1);
    const svg = document.querySelector('.dk-visage-svg');
    expect(svg?.getAttribute('data-pose')).toBe('clin');
  });

  it('n’exécute jamais un secours silencieux quand le modèle local échoue', async () => {
    const genererMock = vi.fn<(opts: OptionsGenerationDarkLocale) => Promise<ResultatGenerationDarkLocale>>(
      async () => ({
        ok: false,
        source: 'repli-deterministe',
        modeleCharge: false,
        raison: 'Modèle local non installé sur cet appareil (manifest.json absent).',
      }),
    );

    render(<DarkKamiScene offres={[]} genererLocal={genererMock} />);
    const champ = screen.getByLabelText('Parler à Dark Kami');
    fireEvent.change(champ, { target: { value: 'Tu fais quoi ce soir ?' } });
    fireEvent.submit(champ.closest('form')!);

    await waitFor(() => {
      const bandeau = document.querySelector('[data-moteur-dark="repli"]');
      expect(bandeau).not.toBeNull();
      expect(bandeau?.textContent).toContain('manifest.json absent');
    });
    expect(screen.getAllByText('Tu fais quoi ce soir ?')).toHaveLength(1);
  });

  it('coupe strictement la voix quand le château est muet et relit la session entre visites', async () => {
    setStudioSoundEnabled(false);
    const genererMock = vi.fn<(opts: OptionsGenerationDarkLocale) => Promise<ResultatGenerationDarkLocale>>(
      async () => ({
        ok: false,
        source: 'repli-deterministe',
        modeleCharge: false,
        raison: 'Manifest absent',
      }),
    );

    const { unmount } = render(<DarkKamiScene offres={[]} genererLocal={genererMock} />);
    const champ = screen.getByLabelText('Parler à Dark Kami');
    fireEvent.change(champ, { target: { value: 'Salut planète obsidienne' } });
    fireEvent.submit(champ.closest('form')!);

    await waitFor(() => {
      expect(document.querySelector('[data-moteur-dark="repli"]')).not.toBeNull();
    });
    // Château muet : aucune synthèse vocale déclenchée
    expect(speakSpy).not.toHaveBeenCalled();

    // Cliquer sur Écouter affiche la raison et ne parle toujours pas
    fireEvent.click(screen.getByRole('button', { name: 'Écouter la réponse de Dark Kami' }));
    expect(speakSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/son du château est coupé/i)).toBeTruthy();

    // Simule une nouvelle visite (démontage + remontage) : la session est relue
    unmount();
    render(<DarkKamiScene offres={[]} genererLocal={genererMock} />);
    expect(screen.getByText('Salut planète obsidienne')).toBeTruthy();
  });

  it('expose urisPreferees() avec les voix françaises locales prioritaires', () => {
    const uris = urisPreferees([
      { name: 'Remote Voice', lang: 'fr-FR', voiceURI: 'remote-1', localService: false, default: false } as SpeechSynthesisVoice,
      { name: 'Paul Local', lang: 'fr-FR', voiceURI: 'local-paul', localService: true, default: false } as SpeechSynthesisVoice,
      { name: 'English Local', lang: 'en-US', voiceURI: 'local-en', localService: true, default: false } as SpeechSynthesisVoice,
    ]);
    expect(uris).toContain('local-paul');
    expect(uris).not.toContain('local-en');
  });

  it('refuse explicitement un manifest HTML, un SHA noyau divergent, et valide un manifest ONNX q4f16 conforme', async () => {
    reinitialiserMoteurDarkKami();
    const fetchOrig = globalThis.fetch;
    try {
      globalThis.fetch = vi.fn(async () => new Response('<html>404</html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })) as typeof fetch;
      await expect(verifierManifestLocal('http://127.0.0.1/modeles/dark-kami-q4f16/')).rejects.toThrow(/manifest\.json absent/i);

      globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
        schema_version: 1,
        model_id: 'dark-kami-q4f16',
        base_model: 'Qwen/Qwen2.5-0.5B-Instruct',
        dtype: 'q4f16',
        training_mode: 'smoke-cpu',
        noyau_version: 'dark-kami-noyau-v1',
        noyau_sha256: '0000000000000000',
        onnx_file: 'onnx/model_q4f16.onnx',
        external_data_file: 'onnx/model_q4f16.onnx_data',
        use_external_data_format: true,
        onnx_bytes: 10,
        external_data_bytes: 20,
        total_bytes: 30,
        total_mib: 0.01,
      }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch;
      await expect(verifierManifestLocal('http://127.0.0.1/modeles/dark-kami-q4f16/')).rejects.toThrow(/Noyau canonique divergent/i);

      globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const u = String(input);
        if (u.endsWith('manifest.json')) {
          return new Response(JSON.stringify({
            schema_version: 1,
            model_id: 'dark-kami-q4f16',
            base_model: 'Qwen/Qwen2.5-0.5B-Instruct',
            dtype: 'q4f16',
            training_mode: 'smoke-cpu',
            noyau_version: 'dark-kami-noyau-v1',
            noyau_sha256: hashNoyauBase(),
            onnx_file: 'onnx/model_q4f16.onnx',
            external_data_file: 'onnx/model_q4f16.onnx_data',
            use_external_data_format: true,
            onnx_bytes: 10,
            external_data_bytes: 20,
            total_bytes: 30,
            total_mib: 0.01,
          }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (init?.method === 'HEAD' && (u.endsWith('onnx/model_q4f16.onnx') || u.endsWith('onnx/model_q4f16.onnx_data'))) {
          return new Response(null, { status: 200, headers: { 'content-type': 'application/octet-stream' } });
        }
        return new Response('not found', { status: 404 });
      }) as typeof fetch;

      const ok = await verifierManifestLocal('http://127.0.0.1/modeles/dark-kami-q4f16/');
      expect(ok.noyau_sha256).toBe(hashNoyauBase());
      expect(ok.external_data_file).toBe('onnx/model_q4f16.onnx_data');
    } finally {
      globalThis.fetch = fetchOrig;
    }
  });

  it('ne détourne pas « Yo Dark Kami, tu veilles ce soir ? » en recherche d’offres sombres quand le catalogue est rempli', async () => {
    const genererMock = vi.fn<(opts: OptionsGenerationDarkLocale) => Promise<ResultatGenerationDarkLocale>>(
      async () => ({
        ok: true,
        source: 'onnx-local',
        humeur: 'repos',
        texte: 'Ouais, je veille sur l’orbite. Pas la peine de crier.',
        brut: '[humeur:repos] Ouais, je veille sur l’orbite. Pas la peine de crier.',
        premierMotMs: 95,
        dureeTotaleMs: 220,
        tempsChargementMs: 400,
        peripherique: 'wasm',
        manifest: {
          schema_version: 1,
          model_id: 'dark-kami-q4f16',
          base_model: 'HuggingFaceTB/SmolLM2-135M-Instruct',
          dtype: 'q4f16',
          training_mode: 'smoke-cpu',
          noyau_version: 'dark-kami-noyau-v1',
          noyau_sha256: hashNoyauBase(),
          onnx_file: 'onnx/model_q4f16.onnx',
          external_data_file: 'onnx/model_q4f16.onnx_data',
          use_external_data_format: true,
          onnx_bytes: 100,
          external_data_bytes: 200,
          total_bytes: 300,
          total_mib: 0.01,
        },
      }),
    );

    render(<DarkKamiScene offres={CATALOGUE_SYNTHETIQUE_ANALYSE} genererLocal={genererMock} />);
    const champ = screen.getByLabelText('Parler à Dark Kami');
    fireEvent.change(champ, { target: { value: 'Yo Dark Kami, tu veilles ce soir ?' } });
    fireEvent.submit(champ.closest('form')!);

    await waitFor(() => {
      expect(genererMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Ouais, je veille sur l’orbite. Pas la peine de crier.')).toBeTruthy();
    });
    expect(screen.getAllByText('Yo Dark Kami, tu veilles ce soir ?')).toHaveLength(1);
  });
});
