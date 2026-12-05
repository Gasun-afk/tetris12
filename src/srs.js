// Guideline SRS geometry. Game-space Y increases upward; renderer flips it to screen space.
const JLSTZ_KICKS={
 '0>1':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'1>0':[[0,0],[1,0],[1,-1],[0,2],[1,2]],
 '1>2':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'2>1':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
 '2>3':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'3>2':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
 '3>0':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'0>3':[[0,0],[1,0],[1,1],[0,-2],[1,-2]]};
// Correct the final 0>3 test (kept separate for readability).
JLSTZ_KICKS['0>3']=[[0,0],[1,0],[1,1],[0,-2],[1,-2]];
const I_KICKS={
 '0>1':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'1>0':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
 '1>2':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]],'2>1':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
 '2>3':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'3>2':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
 '3>0':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'0>3':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]]};
export const KICKS=(kind,from,to)=>kind==='I'?I_KICKS[`${from}>${to}`]:JLSTZ_KICKS[`${from}>${to}`];
export const SHAPES={
 // 3x3 SRS boxes, pivot at [1,1]
 J:[[0,2],[0,1],[1,1],[2,1]], L:[[2,2],[0,1],[1,1],[2,1]],
 S:[[1,2],[2,2],[0,1],[1,1]], Z:[[0,2],[1,2],[1,1],[2,1]], T:[[1,2],[0,1],[1,1],[2,1]],
 // 4x4 SRS box, pivot at the grid intersection [1.5,1.5]
 I:[[0,1],[1,1],[2,1],[3,1]],
 // O remains visually fixed in its 4x4 box.
 O:[[1,2],[2,2],[1,1],[2,1]]
};
export function rotateCells(cells,dir,kind){
 if(kind==='O') return cells.map(([x,y])=>[x,y]);
 const pivot=kind==='I'?1.5:1;
 return cells.map(([x,y])=>{const dx=x-pivot,dy=y-pivot;return dir>0?[pivot+dy,pivot-dx]:[pivot-dy,pivot+dx];});
}
