// CSS pixels for repeatable tests only. Real layouts follow the game container.
export const VIEWPORTS = [
  { id: 'iphone18', label: 'iPhone 18 / 18 Pro', width: 402, height: 874, mobile: true },
  { id: 'galaxy-bar', label: 'Galaxy S bar phone', width: 384, height: 832, mobile: true },
  { id: 'small-bar', label: 'Small bar phone', width: 375, height: 667, mobile: true },
  { id: 'duo-outer', label: 'iPhone Duo outer', width: 466, height: 678, mobile: true },
  { id: 'duo-outer-safari', label: 'iPhone Duo outer, Safari bars shown', width: 466, height: 540, mobile: true },
  { id: 'duo-inner', label: 'iPhone Duo inner', width: 626, height: 890, mobile: true },
  { id: 'duo-inner-land', label: 'iPhone Duo inner, landscape', width: 890, height: 626, mobile: true },
  { id: 'fold8-outer', label: 'Z Fold 8 outer', width: 475, height: 751, mobile: true },
  { id: 'fold8-inner', label: 'Z Fold 8 inner', width: 704, height: 932, mobile: true },
  { id: 'fold8u-outer', label: 'Z Fold 8 Ultra outer', width: 412, height: 960, mobile: true },
  { id: 'fold8u-inner', label: 'Z Fold 8 Ultra inner', width: 859, height: 954, mobile: true },
  { id: 'laptop', label: 'Laptop browser', width: 1280, height: 800, mobile: false },
  { id: 'desktop', label: 'Desktop browser', width: 1600, height: 900, mobile: false },
]
