# The four small windows onto the systems, on the hire page and at the foot of each case page.
# Each one shows its system before and after: at rest the work is unsorted, and under the pointer it sorts itself.
# Drawn by arithmetic in a 320 × 200 frame. A window can be square, so what matters stays in the middle 200.
# The classes are moved by the stylesheet.
module SystemArtHelper
  ART = Hash.new { |cache, figure| cache[figure] = Drawing.new.draw(figure) }

  def system_art(figure)
    tag.svg(ART[figure].html_safe, class: "system-art art-#{figure}", viewBox: "0 0 320 200", preserveAspectRatio: "xMidYMid slice", "aria-hidden": true, focusable: false)
  end

  class Drawing
    def draw(figure) = send(figure)

    private

    def n(value) = value.round(1).to_s.delete_suffix(".0")

    # Six machines. The jobs start scattered and late, then close up to the left. The lit one is the order being followed
    def schedule
      lanes = [ [ [ 0, 46 ], [ 14, 30 ], [ 26, 58 ] ], [ [ 22, 60 ], [ 30, 34 ] ], [ [ 8, 34 ], [ 34, 50 ], [ 12, 40 ] ], [ [ 46, 40 ], [ 20, 62 ] ], [ [ 4, 56 ], [ 42, 28 ], [ 16, 36 ] ], [ [ 60, 44 ], [ 24, 38 ] ] ]
      lit = [ [ 0, 0 ], [ 2, 1 ], [ 4, 1 ], [ 5, 1 ] ]
      lanes.each_with_index.map do |jobs, row|
        y = 24 + (row * 27)
        x = late = 66
        bars = jobs.each_with_index.map do |(gap, width), i|
          late += gap
          bar = %(<rect class="job-bar#{" is-lit" if lit.include?([ row, i ])}" x="#{x}" y="#{y}" width="#{width}" height="17" style="--late:#{late - x}px;--i:#{row + i}"/>)
          x += width + 3
          late += width + 3
          bar
        end
        %(<path class="track" d="M0 #{y + 8.5}H320"/>#{bars.join})
      end.join
    end

    # One call: the agent speaks, the customer answers, and a person takes the last turn
    def calls
      46.times.map do |i|
        turn = i < 17 ? :agent : (i < 29 ? :customer : (i < 37 ? :agent : :person))
        phase = { agent: i, customer: i - 17, person: i - 37 }[turn]
        height = 10 + (66 * (Math.sin((phase * 0.9) + 0.7).abs**0.8) * (0.55 + (0.45 * Math.sin(phase * 0.37).abs)))
        y = turn == :agent ? 92 - height : 108
        %(<rect class="say say-#{turn}" x="#{n(66 + (i * 4.15))}" y="#{y.round(1)}" width="2.7" height="#{height.round(1)}" rx="1.35" style="--i:#{i}"/>)
      end.join + %(<path class="track" d="M0 100H320"/><circle class="hand" cx="218" cy="100" r="6"/>)
    end

    # Two books. The threads cross until every line faces its match, and one line waits for a person
    def ledgers
      order = [ 3, 0, 4, 1, 2 ]
      rows = 5.times.map { |i| 25 + (i * 32) }
      left = rows.each_with_index.map { |y, i| %(<rect class="plate#{" is-lit" if i == 1}" x="-20" y="#{y}" width="140" height="22"/><path class="ink" d="M#{110 - [ 34, 24, 40, 30, 36 ][i]} #{y + 11}H110"/>) }
      right = order.each_with_index.map do |to, i|
        %(<g class="match" style="--dy:#{(i - to) * 32}px;--i:#{i}"><rect class="plate#{" is-lit" if i == 1}" x="200" y="#{rows[to]}" width="140" height="22"/><path class="ink" d="M210 #{rows[to] + 11}h#{[ 34, 24, 40, 30, 36 ][i]}"/></g>)
      end
      crossed = order.each_with_index.map { |to, i| %(<path class="thread#{" is-lit" if i == 1}" d="M120 #{rows[i] + 11}C160 #{rows[i] + 11} 160 #{rows[to] + 11} 200 #{rows[to] + 11}"/>) }
      straight = rows.each_with_index.map { |y, i| %(<path class="thread#{" is-lit" if i == 1}" d="M120 #{y + 11}H200"/>) }
      %(<g class="crossed">#{crossed.join}</g><g class="straight">#{straight.join}</g>#{left.join}#{right.join})
    end

    # A line of orders through four gates. The one that can't be verified drops out and waits
    def orders
      gates = [ 74, 132, 190, 248 ].map { |x| %(<path class="gate" d="M#{x} 36V128"/>) }
      dots = 9.times.map { |i| %(<circle class="order#{" is-held" if i == 4}" cx="#{34 + (i * 32)}" cy="82" r="8.5" style="--i:#{i}"/>) }
      %(<path class="track" d="M0 82H320"/><path class="shelf" d="M128 164H196"/>#{gates.join}#{dots.join})
    end
  end
end
