"""Mesurer le mouvement exporté, y compris les quaternions entiers de gltfpack."""
import json
import math
import struct
from pathlib import Path

def amplitude_femurs(path):
    b=path.read_bytes()
    n=struct.unpack_from('<I',b,12)[0]
    g=json.loads(b[20:20+n]);binary=b[28+n:]
    clips={}
    for anim in g['animations']:
        mesures={}
        for canal in anim['channels']:
            cible=canal['target']
            nom=g['nodes'][cible['node']].get('name')
            if cible['path']!='rotation' or nom not in ('UpperLeg.L','UpperLeg.R'):continue
            a=g['accessors'][anim['samplers'][canal['sampler']]['output']]
            v=g['bufferViews'][a['bufferView']]
            fmt='<'+{5126:'f',5122:'h',5120:'b'}[a['componentType']]*4
            debut=v.get('byteOffset',0)+a.get('byteOffset',0)
            pas=v.get('byteStride',struct.calcsize(fmt))
            poses=[]
            for k in range(a['count']):
                q=struct.unpack_from(fmt,binary,debut+k*pas)
                norme=math.sqrt(sum(x*x for x in q))
                poses.append([x/norme for x in q])
            produit=min(abs(sum(x*y for x,y in zip(poses[0],q))) for q in poses)
            mesures[nom]=math.degrees(2*math.acos(min(1,produit)))
        clips[anim['name']]=mesures
    assert 'idle' in clips
    for jambe in ('UpperLeg.L','UpperLeg.R'):
        assert clips['walk'][jambe]>30 and clips['run'][jambe]>clips['walk'][jambe]+15, clips
    return {k:round(min(v.values()),1) for k,v in clips.items() if k in ('walk','run')}

if __name__=='__main__':
    for path in sorted((Path(__file__).resolve().parents[1]/'assets'/'character').glob('*.glb')):
        print(path.name,amplitude_femurs(path))
