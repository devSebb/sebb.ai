module Portfolio
  # The devSebb mark: a D split by an S-shaped cut, on a grid of 32. The upper half is plain, the lower half is lit.
  # Used by the pages and by script/icons.rb, so every size is the same drawing.
  module Mark
    module_function

    # The two halves as path data. `cut` is the width of the gap between them.
    def halves(cut: 2.6)
      h = cut / 2.0
      upper = [ [ 3, 3 ], [ 20, 3 ], [ 29 - h, 12 - h ], [ 13 - h, 12 - h ], [ 13 - h, 16 + h ], [ 20 - h, 16 + h ], [ 20 - h, 20 - h ], [ 3, 20 - h ] ]
      lower = [ [ 29, 12 + h ], [ 29, 20 ], [ 20, 29 ], [ 3, 29 ], [ 3, 20 + h ], [ 20 + h, 20 + h ], [ 20 + h, 16 - h ], [ 13 + h, 16 - h ], [ 13 + h, 12 + h ] ]
      [ upper, lower ].map { |points| "M#{points.map { |point| point.map { |v| v.round(2) }.join(" ") }.join("L")}Z" }
    end
  end
end
