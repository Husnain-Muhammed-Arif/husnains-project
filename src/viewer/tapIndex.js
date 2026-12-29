import { computeBoundsTree } from 'three-mesh-bvh'

// Finding the part under a finger means searching all the triangles of the model. Each shape gets an index for it,
// made once while loading, which makes a search about 100 times faster.
// indirect: leaves the triangles in their own order. Shapes in one file can share a list of triangles, and sorting it
// for one shape would make the index of the other one wrong, so that part could not be tapped.
export function indexed(geometry) {
  geometry.boundsTree = computeBoundsTree.call(geometry, { indirect: true })
}
