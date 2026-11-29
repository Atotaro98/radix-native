import { createLayerStack, type Layer } from '../utils/overlayLayers'

/** A layer covering x 0–100 at its own row `y` (10px tall), logging its dismissals. */
function setup(...specs: Array<{ name: string; modal?: boolean; y: number }>) {
  const stack = createLayerStack()
  const dismissed: string[] = []
  const close = new Map<string, () => void>()
  for (const { name, modal = false, y } of specs) {
    const layer: Layer = {
      modal,
      contains: (px, py) => px >= 0 && px <= 100 && py >= y && py <= y + 10,
      dismiss: () => dismissed.push(name),
    }
    close.set(name, stack.add(layer))
  }
  return { stack, dismissed, close }
}

describe('overlay layers — a touch at a window point', () => {
  it.each`
    case                                                  | layers                                                                             | point        | dismissed
    ${'no layers'}                                        | ${[]}                                                                              | ${[5, 5]}    | ${[]}
    ${'outside the only layer'}                           | ${[{ name: 'a', y: 0 }]}                                                           | ${[5, 500]}  | ${['a']}
    ${'inside the only layer'}                            | ${[{ name: 'a', y: 0 }]}                                                           | ${[5, 5]}    | ${[]}
    ${'outside both: top first, then the one below'}      | ${[{ name: 'a', y: 0 }, { name: 'b', y: 100 }]}                                    | ${[5, 500]}  | ${['b', 'a']}
    ${'inside the top one: nothing below is touched'}     | ${[{ name: 'a', y: 0 }, { name: 'b', y: 100 }]}                                    | ${[5, 105]}  | ${[]}
    ${'inside the lower one: only the top one closes'}    | ${[{ name: 'a', y: 0 }, { name: 'b', y: 100 }]}                                    | ${[5, 5]}    | ${['b']}
    ${'a modal top layer takes the touch (its backdrop)'} | ${[{ name: 'a', y: 0 }, { name: 'menu', modal: true, y: 100 }]}                    | ${[5, 500]}  | ${[]}
    ${'a modal layer shields the layers below it'}        | ${[{ name: 'a', y: 0 }, { name: 'menu', modal: true, y: 100 }, { name: 'c', y: 200 }]} | ${[5, 500]} | ${['c']}
  `('$case', ({ layers, point, dismissed }) => {
    const s = setup(...layers)
    s.stack.touch(point[0], point[1])
    expect(s.dismissed).toEqual(dismissed)
  })

  it('a layer that closes itself when dismissed does not make the touch skip the one below', () => {
    const stack = createLayerStack()
    const dismissed: string[] = []
    const add = (name: string) => {
      const close = stack.add({ modal: false, contains: () => false, dismiss: () => { dismissed.push(name); close() } })
    }
    add('a'); add('b'); add('c')
    stack.touch(0, 0)
    expect(dismissed).toEqual(['c', 'b', 'a'])
    expect(stack.dismissTop()).toBe(false)
  })
})

describe('overlay layers — the back button', () => {
  it('dismisses the top layer alone, modal or not', () => {
    const s = setup({ name: 'a', y: 0 }, { name: 'menu', modal: true, y: 100 })
    expect(s.stack.dismissTop()).toBe(true)
    expect(s.dismissed).toEqual(['menu'])
  })

  it('reports that there was nothing to dismiss', () => {
    expect(createLayerStack().dismissTop()).toBe(false)
  })

  it('a closed layer leaves the stack; the one below is the top again', () => {
    const s = setup({ name: 'a', y: 0 }, { name: 'b', y: 100 })
    s.close.get('b')?.()
    s.stack.dismissTop()
    expect(s.dismissed).toEqual(['a'])
  })

  it('a layer opened again goes on top, whatever its place before', () => {
    const s = setup({ name: 'a', y: 0 }, { name: 'b', y: 100 })
    s.close.get('a')?.()
    s.stack.add({ modal: false, contains: () => false, dismiss: () => s.dismissed.push('a again') })
    s.stack.dismissTop()
    expect(s.dismissed).toEqual(['a again'])
  })
})
