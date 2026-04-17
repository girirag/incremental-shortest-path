// 16 nodes (A–P) arranged in a fixed layout across an 800x600 coordinate space
// Node radius: 22px — all nodes are spaced > 44px apart to avoid overlap

export const GRAPH = {
  nodes: [
    { id: 'A', label: 'A', x: 80,  y: 80  },
    { id: 'B', label: 'B', x: 240, y: 60  },
    { id: 'C', label: 'C', x: 420, y: 80  },
    { id: 'D', label: 'D', x: 600, y: 60  },
    { id: 'E', label: 'E', x: 740, y: 120 },
    { id: 'F', label: 'F', x: 100, y: 220 },
    { id: 'G', label: 'G', x: 280, y: 200 },
    { id: 'H', label: 'H', x: 460, y: 210 },
    { id: 'I', label: 'I', x: 640, y: 220 },
    { id: 'J', label: 'J', x: 160, y: 360 },
    { id: 'K', label: 'K', x: 360, y: 340 },
    { id: 'L', label: 'L', x: 540, y: 360 },
    { id: 'M', label: 'M', x: 720, y: 360 },
    { id: 'N', label: 'N', x: 100, y: 500 },
    { id: 'O', label: 'O', x: 380, y: 510 },
    { id: 'P', label: 'P', x: 640, y: 500 },
  ],
  edges: [
    // Top row connections
    { id: 'A-B', from: 'A', to: 'B', weight: 4  },
    { id: 'B-C', from: 'B', to: 'C', weight: 7  },
    { id: 'C-D', from: 'C', to: 'D', weight: 3  },
    { id: 'D-E', from: 'D', to: 'E', weight: 9  },

    // Top to middle
    { id: 'A-F', from: 'A', to: 'F', weight: 6  },
    { id: 'B-G', from: 'B', to: 'G', weight: 2  },
    { id: 'C-H', from: 'C', to: 'H', weight: 5  },
    { id: 'D-I', from: 'D', to: 'I', weight: 8  },
    { id: 'E-I', from: 'E', to: 'I', weight: 11 },

    // Middle row connections
    { id: 'F-G', from: 'F', to: 'G', weight: 14 },
    { id: 'G-H', from: 'G', to: 'H', weight: 10 },
    { id: 'H-I', from: 'H', to: 'I', weight: 1  },

    // Middle to lower-middle
    { id: 'F-J', from: 'F', to: 'J', weight: 3  },
    { id: 'G-K', from: 'G', to: 'K', weight: 13 },
    { id: 'H-K', from: 'H', to: 'K', weight: 6  },
    { id: 'I-L', from: 'I', to: 'L', weight: 4  },
    { id: 'I-M', from: 'I', to: 'M', weight: 20 },

    // Lower-middle row connections
    { id: 'J-K', from: 'J', to: 'K', weight: 8  },
    { id: 'K-L', from: 'K', to: 'L', weight: 5  },
    { id: 'L-M', from: 'L', to: 'M', weight: 7  },

    // Lower-middle to bottom
    { id: 'J-N', from: 'J', to: 'N', weight: 2  },
    { id: 'K-O', from: 'K', to: 'O', weight: 9  },
    { id: 'L-P', from: 'L', to: 'P', weight: 12 },
    { id: 'M-P', from: 'M', to: 'P', weight: 3  },

    // Bottom row connections
    { id: 'N-O', from: 'N', to: 'O', weight: 15 },
    { id: 'O-P', from: 'O', to: 'P', weight: 6  },

    // Cross / shortcut edges for interesting trade-offs
    { id: 'B-H', from: 'B', to: 'H', weight: 17 },
    { id: 'G-J', from: 'G', to: 'J', weight: 16 },
  ],
};
