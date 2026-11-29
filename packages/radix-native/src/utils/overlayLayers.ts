/**
 * Pure: the open layers of one portal host, in the order they opened, and who
 * a touch or the back button dismisses (Radix DismissableLayer).
 */

/** An open Anchored overlay, for outside-touch and back-button dismissal. */
export interface Layer {
  /** Modal layers have their own backdrop; outside touches never reach layers below them. */
  modal: boolean
  /** Whether a window point is inside the layer (its content) or its anchor (the trigger toggles itself). */
  contains: (x: number, y: number) => boolean
  dismiss: () => void
}

export interface LayerStack {
  /** Opens `layer` above every layer already open; the returned function closes it. */
  add: (layer: Layer) => () => void
  /**
   * A touch at a window point: from the top down, every non-modal layer the
   * point is outside of is dismissed, stopping at the first layer that is modal
   * (its backdrop takes the touch) or that contains the point.
   */
  touch: (x: number, y: number) => void
  /** The back button (Radix: Escape) dismisses the top layer alone; false when there is none. */
  dismissTop: () => boolean
}

export function createLayerStack(): LayerStack {
  let layers: Layer[] = []
  return {
    add(layer) {
      layers = [...layers, layer]
      return () => { layers = layers.filter((l) => l !== layer) }
    },
    touch(x, y) {
      // A snapshot: dismissing a layer may close it (and remove it) while the touch is still walking down
      const open = layers
      for (let i = open.length - 1; i >= 0; i--) {
        const layer = open[i]
        if (layer.modal || layer.contains(x, y)) break
        layer.dismiss()
      }
    },
    dismissTop() {
      const top = layers[layers.length - 1]
      if (!top) return false
      top.dismiss()
      return true
    },
  }
}
