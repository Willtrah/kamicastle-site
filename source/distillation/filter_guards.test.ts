import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  exigerIntegriteSplits,
  verifierIntegriteSplits,
  type ConversationSplit,
} from './filter_guards';

function conv(id: string, user: string, assistant: string): ConversationSplit {
  return {
    conversation_id: id,
    source: 'canon-mono',
    messages: [
      { role: 'system', content: 'noyau' },
      { role: 'user', content: user },
      { role: 'assistant', content: assistant },
    ],
  };
}

describe('Chantier B · Garde-fous exécutables val/train 0,00 % doublon et plafond 2 occurrences', () => {
  it('refuse tout doublon textuel assistant entre val et train (exact ou normalisé) avec code de sortie non nul', () => {
    const train = [
      conv('tr-1', 'Salut Dark Kami', '[humeur:repos] L’orbite est calme ce soir.'),
      conv('tr-2', 'Ouvre ta porte', '[humeur:porte] Le verrou ne bouge pas d’un millimètre.'),
    ];
    // Même texte assistant dans val sous un autre conversation_id et avec une casse/humeur différente
    const valAvecDoublon = [
      conv('va-1', 'Bonsoir la sphère', '[humeur:dort] l orbite est calme ce soir !'),
    ];

    const res = verifierIntegriteSplits(train, valAvecDoublon, 2);
    expect(res.ok).toBe(false);
    expect(res.doublons_textuels_val_train_normalises).toBe(1);
    expect(() => exigerIntegriteSplits(train, valAvecDoublon, 2)).toThrow(/doublons textuels assistant val\/train/i);

    // Preuve CLI : le processus échoue avec un code de sortie non nul
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dk-guard-'));
    try {
      const trPath = path.join(tmpDir, 'train.jsonl');
      const vaPath = path.join(tmpDir, 'val.jsonl');
      fs.writeFileSync(trPath, train.map(c => JSON.stringify(c)).join('\n') + '\n', 'utf8');
      fs.writeFileSync(vaPath, valAvecDoublon.map(c => JSON.stringify(c)).join('\n') + '\n', 'utf8');

      const proc = spawnSync(
        process.execPath,
        [
          '--import',
          'tsx',
          path.resolve(import.meta.dirname, 'filter_guards.ts'),
          '--train',
          trPath,
          '--val',
          vaPath,
          '--max-occ',
          '2',
        ],
        { cwd: path.resolve(import.meta.dirname, '..'), encoding: 'utf8' },
      );
      expect(proc.status).not.toBe(0);
      expect(proc.stderr).toMatch(/GARDE-FOU INTEGRITE SPLITS ECHOUE/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('refuse toute réponse assistant dépassant max_occurrences_reponse_train = 2', () => {
    const trainTropRepete = [
      conv('tr-1', 'Question 1', '[humeur:porte] Accès refusé sur mon seuil.'),
      conv('tr-2', 'Question 2', '[humeur:porte] Accès refusé sur mon seuil.'),
      conv('tr-3', 'Question 3', '[humeur:porte] Accès refusé sur mon seuil.'),
    ];
    const valPropre = [conv('va-1', 'Autre question', '[humeur:repos] Ciel dégagé sur l’observatoire.')];

    const res = verifierIntegriteSplits(trainTropRepete, valPropre, 2);
    expect(res.ok).toBe(false);
    expect(res.max_occurrences_reponse_train).toBe(3);
    expect(() => exigerIntegriteSplits(trainTropRepete, valPropre, 2)).toThrow(/plafond train depasse/i);
  });

  it('valide un split réellement disjoint avec 0,00 % doublon val/train et <= 2 occurrences train', () => {
    const train = [
      conv('tr-1', 'Question 1', '[humeur:repos] Orbite calme et ciel limpide.'),
      conv('tr-2', 'Question 2', '[humeur:repos] Orbite calme et ciel limpide.'),
      conv('tr-3', 'Question 3', '[humeur:porte] Cette porte ne s’ouvre pour personne.'),
    ];
    const val = [
      conv('va-1', 'Question 4', '[humeur:rose] Ce n’est pas du rose, c’est une hausse thermique !'),
    ];
    const res = exigerIntegriteSplits(train, val, 2);
    expect(res.ok).toBe(true);
    expect(res.doublons_textuels_val_train_exacts).toBe(0);
    expect(res.doublons_textuels_val_train_normalises).toBe(0);
    expect(res.max_occurrences_reponse_train).toBe(2);
  });
});
