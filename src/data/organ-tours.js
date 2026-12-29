// The real tours are not part of this copy. This example shows the form.
// steps: { title, text, part, also, side }. part glows orange, also: glows blue. side: 'palm' is the front, 'back' the back.
const example = (part) => ({ name: 'Example', from: [], steps: [{ title: 'Example', text: 'The real tours are not part of this copy.', part, side: 'palm' }] })

export const TOURS = { heart: example('left-ventricle'), lungs: example('trachea'), 'food-pipe': example('esophagus'), thymus: example('thymus') }
