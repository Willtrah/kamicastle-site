import {expect,it} from 'vitest';
import * as T from 'three';
import {animerPlanetes,planetesGenesis} from './genesis-planetes';
import {liberer} from './genesis-formes';

it('réserve la roue à Dark Kami et dégage complètement la cavalière',()=>{
 const scene=new T.Group();
 const astres=planetesGenesis(scene);
 const dark=astres[1]!,roue=dark.roueMahoraga!;
 expect(astres[0]!.roueMahoraga).toBeUndefined();
 expect(roue.children.filter(m=>m instanceof T.Mesh)).toHaveLength(2);
 for(const monte of [false,true]){
   dark.node.userData.montee=monte;
   animerPlanetes(astres,2,true);
   scene.updateMatrixWorld(true);
   const cadre=new T.Box3().setFromObject(roue,true);
   expect(cadre.min.y-1.55).toBeGreaterThan(monte?2.45:.86);
   expect(cadre.max.x-cadre.min.x).toBeGreaterThan(1.6);
 }
 liberer(scene);
});
