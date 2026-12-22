# The seven doors on the home page. Each picture is geometry taken from that app's own world and
# drawn by arithmetic, so it is sharp at any size. It sits in a 300 × 300 square and may run past
# its top and bottom edge, because a door can be much taller than it is wide.
#
# Classes the stylesheet moves: turn (rotates), run (dashes travel), hall (grows by one step of itself),
# rise (grows from its foot), near and far (slide towards each other), hop (jumps).
module DoorArtHelper
  include Math

  GOLDEN = Math::PI * (3 - Math.sqrt(5))
  ART = Hash.new { |cache, slug| cache[slug] = Drawing.new.draw(slug) }

  def door_art(slug)
    tag.svg(ART[slug].html_safe, class: "door-art art-#{slug}", viewBox: "0 0 300 300", "aria-hidden": true, focusable: false)
  end

  class Drawing
    PAPAYA = File.read(Rails.root.join("app/views/rooms/_papayal.html.erb"))[/id="pp-papaya" d="([^"]+)"/, 1]

    def draw(slug) = send(slug.tr("-", "_"))

    private

    def n(value) = value.round(1).to_s.delete_suffix(".0")
    def at(x, y) = "#{n(x)} #{n(y)}"
    def polar(radius, angle) = [ 150 + (radius * Math.cos(angle)), 150 + (radius * Math.sin(angle)) ]
    def dots(points) = points.map { |x, y| "M#{at(x, y)}h0" }.join

    # A noria is a water wheel. Forty-eight streams turn around one still point.
    def noria
      streams = 48.times.map do |i|
        start = i * 2 * Math::PI / 48
        points = 9.times.map { |s| polar(26 + (108.0 * s / 8), start + (1.25 * ((s / 8.0)**1.25))) }
        %(<path d="M#{points.map { |x, y| at(x, y) }.join("L")}" stroke-width="#{i % 3 == 0 ? 3.4 : 1.5}"/>)
      end
      buckets = 16.times.map { |i| polar(141, (i * 2 * Math::PI / 16) + 1.25) }
      rings = [ 168, 214, 276, 354, 450 ].each_with_index.map { |r, i| %(<circle cx="150" cy="150" r="#{r}" stroke-opacity="#{(0.34 / (i + 1)).round(2)}"/>) }
      %(<defs><radialGradient id="da-noria" gradientUnits="userSpaceOnUse" cx="150" cy="150" r="136"><stop offset=".16" stop-color="#00E5FF" stop-opacity="0"/><stop offset=".55" stop-color="#00E5FF"/><stop offset="1" stop-color="#5CFFC0"/></radialGradient></defs>
        <g fill="none" stroke="#00E5FF">#{rings.join}</g>
        <g class="turn"><g fill="none" stroke="url(#da-noria)" stroke-linecap="round" stroke-linejoin="round">#{streams.join}</g>
        <path d="#{dots(buckets)}" stroke="#D9FFF4" stroke-width="7" stroke-linecap="round"/></g><circle cx="150" cy="150" r="5" fill="#fff"/>)
    end

    # The game's town grid in isometric view, and three of its eight robots
    def goal_diggers
      iso = ->(x, y, z = 0) { [ 150 + ((x - y) * 0.866), 214 + ((x + y) * 0.5) - z ] }
      poly = ->(points, fill) { %(<path d="M#{points.map { |x, y| at(x, y) }.join("L")}Z" fill="#{fill}"/>) }
      lines = (-12..12).flat_map { |i| k = i * 46; [ [ iso[k, -640], iso[k, 640] ], [ iso[-640, k], iso[640, k] ] ] }
      grid = %(<path d="#{lines.map { |a, b| "M#{at(*a)}L#{at(*b)}" }.join}" stroke="#DEDCD3" fill="none"/>)
      road = poly[[ iso[-640, -23], iso[640, -23], iso[640, 23], iso[-640, 23] ], "#E6E4DB"] +
        %(<path d="M#{at(*iso[-640, 0])}L#{at(*iso[640, 0])}" stroke="#fff" stroke-width="3" stroke-dasharray="14 12"/>)
      box = lambda do |x, y, w, d, h, top, left, right, z = 0|
        poly[[ iso[x, y, z + h], iso[x + w, y, z + h], iso[x + w, y + d, z + h], iso[x, y + d, z + h] ], top] +
          poly[[ iso[x, y + d, z + h], iso[x + w, y + d, z + h], iso[x + w, y + d, z], iso[x, y + d, z] ], left] +
          poly[[ iso[x + w, y, z + h], iso[x + w, y + d, z + h], iso[x + w, y + d, z], iso[x + w, y, z] ], right]
      end
      parcels = [ [ -150, -128, 0 ], [ -112, -150, 0 ], [ -140, -136, 34 ] ].map { |x, y, z| box[x, y, 34, 34, 34, "#EBC08E", "#D9A066", "#C08650", z] }
      tower = box[-92, -190, 62, 62, 96, "#fff", "#EFEDE6", "#DAD7CC"] + box[-96, -194, 70, 70, 8, "#FF7A5C", "#E8593F", "#CC4630", 96]
      crew = [ [ "sprinter", "#FF5A4E", 24, 122, 1.18 ], [ "gambler", "#FFC21A", 184, 112, 1.22 ], [ "clerk", "#2F5BFF", 72, 124, 1.95 ] ].map do |model, colour, x, y, scale|
        %(<g transform="translate(#{x} #{y}) scale(#{scale})"><g class="hop">#{robot(model, colour)}</g></g>)
      end
      grid + road + tower + parcels.join + crew.join
    end

    def robot(model, colour)
      shape = { "sprinter" => %( transform="translate(0 15) scale(1 .75)"), "clerk" => %( transform="translate(5 0) scale(.875 1.04)") }[model]
      shell = {
        "sprinter" => %(<path d="M10 43 20 24q2-4 8-4h24q6 0 9 4l9 18v7q0 8-9 8H20q-10 0-10-8Z" fill="#{colour}"/>),
        "gambler" => %(<ellipse cx="40" cy="37" rx="28" ry="25" fill="#{colour}"/>),
        "clerk" => %(<rect x="13" y="17" width="54" height="40" rx="6" fill="#{colour}"/>)
      }[model]
      glasses = %(<g fill="none" stroke="#a9c5ff" stroke-width="2"><rect x="21" y="27" width="17" height="16" rx="3"/><rect x="42" y="27" width="17" height="16" rx="3"/><path d="M38 32h4"/></g>) if model == "clerk"
      %(<ellipse cx="40" cy="66" rx="29" ry="4" fill="#17171b" opacity=".12"/><g fill="#33343a"><rect x="16" y="51" width="13" height="14" rx="5"/><rect x="53" y="51" width="13" height="14" rx="5"/></g><g#{shape}>
        <path d="M42 19V10l5-4" fill="none" stroke="#64646b" stroke-width="2.6" stroke-linecap="round"/><circle cx="48" cy="5" r="3" fill="#{colour}"/><rect x="8" y="34" width="64" height="13" rx="4" fill="#45454c"/>#{shell}
        <path d="M15 46q2 8 12 8h26q10 0 12-8v4q-2 9-12 9H26q-10 0-11-9Z" fill="#17171b" opacity=".32"/><rect x="19" y="24" width="42" height="23" rx="7" fill="#22242b"/>#{glasses}
        <g fill="#fffef4"><rect x="29" y="30" width="5" height="10" rx="2.5"/><rect x="46" y="30" width="5" height="10" rx="2.5"/></g><path d="M21 21q2-2 7-2h18" stroke="#fff" opacity=".52" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>)
    end

    # The real mark is a doorway. The same arch repeats outward by one ratio towards one vanishing point, so
    # growing the whole hall by that ratio lands every arch on the next: a walk that never ends.
    # The light of the app's three sections falls out across the floor.
    HALL = 1.24

    def alias
      scale, eye = 0.86, 194.0
      sill = eye + (42 * scale)
      place = "translate(150 #{n(eye)}) scale(#{scale}) translate(-100 -150)"
      arch = "M22 192V120A160 160 0 0 1 100 6A160 160 0 0 1 178 120V192"
      across = ->(share, y) { 150 + (share * 32 * scale * (y - eye) / (sill - eye)) }
      halls = 9.times.map do |i|
        k = (HALL**i).round(3)
        motes = [ -0.86, -0.52, -0.18, 0.18, 0.52, 0.86 ].each_with_index.map { |share, lane| y = sill * (lane.even? ? 1.02 : 1.045); [ across[share, y], y ] }
        %(<g transform="translate(150 #{n(eye)}) scale(#{k}) translate(-150 -#{n(eye)})" opacity="#{(0.78**i).round(2)}"><path d="#{arch}" transform="#{place}" stroke-width="2.4"/><path d="M#{at(150 - (78 * scale), sill)}H#{n(150 + (78 * scale))}" stroke-opacity=".4"/><path d="#{dots(motes)}" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/></g>)
      end
      beams = [ [ -1, -0.5, "#FF8A3D" ], [ -0.5, 0.5, "#3DD8F0" ], [ 0.5, 1, "#B794FF" ] ].each_with_index.map do |(from, to, colour), i|
        %(<linearGradient id="da-alias-#{i}" gradientUnits="userSpaceOnUse" x1="0" y1="#{n(sill)}" x2="0" y2="520"><stop offset="0" stop-color="#{colour}"/><stop offset=".2" stop-color="#{colour}" stop-opacity=".5"/><stop offset=".55" stop-color="#{colour}" stop-opacity=".13"/><stop offset="1" stop-color="#{colour}" stop-opacity="0"/></linearGradient>
          <path d="M#{at(across[from, sill], sill)}L#{at(across[to, sill], sill)}L#{at(across[to, 520], 520)}L#{at(across[from, 520], 520)}Z" fill="url(#da-alias-#{i})"/>)
      end
      %(<defs><radialGradient id="da-alias" gradientUnits="userSpaceOnUse" cx="150" cy="176" r="230"><stop offset="0" stop-color="#3DD8F0" stop-opacity=".62"/><stop offset=".45" stop-color="#3DD8F0" stop-opacity=".15"/><stop offset="1" stop-color="#3DD8F0" stop-opacity="0"/></radialGradient>
          <linearGradient id="da-alias-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3DD8F0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
        <circle cx="150" cy="176" r="230" fill="url(#da-alias)"/>#{beams.join}<g class="hall" fill="none" stroke="#3DD8F0" stroke-width="1.4">#{halls.join}</g>
        <g transform="#{place}"><path d="M66 150H134V192H66Z" fill="url(#da-alias-in)"/><path d="M22 192V120A160 160 0 0 1 100 6A160 160 0 0 1 178 120V192H132V152H68V192ZM68 118A110 110 0 0 1 100 46A110 110 0 0 1 132 118Z" fill="#EDE7DC" fill-rule="evenodd"/></g>)
    end

    # The real mark on the app's own gift-card orange. Around it, seeds set by the golden angle, as a papaya sets them
    def papayal
      seeds = (44..1500).map { |i| [ 16.8 * Math.sqrt(i), i * GOLDEN ] }.group_by { |radius, _| ((radius - 108) / 75).floor }
      field = seeds.map do |band, points|
        %(<path class="seeds" style="--i:#{band}" d="#{dots(points.map { |radius, angle| polar(radius, angle) }.select { |x, y| x.between?(-20, 320) && y.between?(-420, 720) })}" stroke-width="#{n(4.5 + (band * 1.5))}" stroke-opacity="#{(0.85 / (1 + (band * 0.42))).round(2)}"/>)
      end
      %(<defs><radialGradient id="da-papayal" gradientUnits="userSpaceOnUse" cx="150" cy="150" r="330"><stop offset="0" stop-color="#FFC04D"/><stop offset=".5" stop-color="#F99D10"/><stop offset="1" stop-color="#E98A00"/></radialGradient></defs>
        <rect x="-700" y="-900" width="1700" height="2100" fill="url(#da-papayal)"/><g stroke="#fff" stroke-linecap="round">#{field.join}</g>
        <path transform="translate(150 150) scale(.36) translate(-268.7 -268.7)" fill-rule="evenodd" d="M268.7 15.2a253.5 253.5 0 1 0 .1 0Z#{PAPAYA}" fill="#fff"/>)
    end

    # The hexagon from the logo as a solid, and the circuit it feeds
    def hatchet
      traces = 26.times.map do |i|
        side = i.even? ? 1 : -1
        y = 150 + ((i / 2) - 6) * 12.5
        turn = 88 + ((i * 37) % 40)
        drop = ((i / 2) - 6) * (18 + ((i * 13) % 14))
        x = 150 + (side * turn)
        x2 = x + (side * drop.abs)
        ended = 150 + (side * (190 + ((i * 53) % 70)))
        [ "M#{at(150 + (side * 40), y)}H#{n(x)}L#{at(x2, y + drop)}#{"H#{n(ended)}" if (ended - x2) * side > 0}V#{n((y + drop) + ((drop <=> 0) * 420))}", [ x2, y + drop ] ]
      end
      corner = ->(k, r) { a = (k * Math::PI / 3) - (Math::PI / 2); at(150 + (r * Math.cos(a)), 150 + (r * Math.sin(a))) }
      face = ->(ks, fill, r = 82) { %(<path d="M#{ks.map { |k| k ? corner[k, r] : "150 150" }.join("L")}Z" fill="#{fill}"/>) }
      paths = traces.map(&:first)
      %(<defs><radialGradient id="da-hatchet"><stop offset="0" stop-color="#E23C42" stop-opacity=".75"/><stop offset=".5" stop-color="#C4262C" stop-opacity=".22"/><stop offset="1" stop-color="#C4262C" stop-opacity="0"/></radialGradient></defs>
        <circle cx="150" cy="150" r="240" fill="url(#da-hatchet)"/>
        <g fill="none" stroke-width="2"><path d="#{paths.join}" stroke="#3A4C66"/><path class="run" d="#{paths.each_slice(3).map(&:first).join}" stroke="#FF6B70" stroke-width="2.6" stroke-dasharray="26 150"/></g>
        <path d="#{dots(traces.map(&:last))}" stroke="#6E84A6" stroke-width="7" stroke-linecap="round"/>
        #{face[[ 0, 1, nil, 5 ], "#FF7075"]}#{face[[ 5, nil, 3, 4 ], "#D22F35"]}#{face[[ 1, 2, 3, nil ], "#911B20"]}
        <path d="M#{corner[5, 82]}L150 150L#{corner[1, 82]}M150 150V232" stroke="#fff" stroke-opacity=".28" fill="none" stroke-width="1.6"/>)
    end

    # Growth: thirteen columns on a logistic curve, and the live point where it is now
    def twitchmetrics
      grow = ->(i) { 34 + (176 / (1 + Math.exp(-(i - 6.6) * 0.62))) + (i.odd? ? -7 : 0) }
      columns = 11.times.map { |i| %(<rect class="rise" style="--i:#{i}" x="#{n(18 + (i * 24.4))}" y="#{n(262 - grow[i])}" width="16" height="900" rx="5"/>) }
      curve = 11.times.map { |i| [ 26 + (i * 24.4), 262 - grow[i] - 22 ] }
      line = curve.each_cons(2).map { |(x1, y1), (x2, y2)| "C#{at(x1 + 11, y1)} #{at(x2 - 11, y2)} #{at(x2, y2)}" }.join
      rules = (-9..13).map { |i| "M-600 #{(i * 52) + 2}H900" }.join
      %(<defs><linearGradient id="da-tm" gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="640"><stop offset="0" stop-color="#FF6A55"/><stop offset=".34" stop-color="#E32C19"/><stop offset="1" stop-color="#5E140C"/></linearGradient></defs>
        <path d="#{rules}" stroke="#3A3C42" stroke-dasharray="3 7"/><g fill="url(#da-tm)">#{columns.join}</g>
        <path d="M#{at(*curve.first)}#{line}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        <circle class="beat" cx="#{n(curve.last[0])}" cy="#{n(curve.last[1])}" r="13" fill="#fff" fill-opacity=".22"/><circle cx="#{n(curve.last[0])}" cy="#{n(curve.last[1])}" r="6" fill="#fff"/>)
    end

    # Two audiences. The points inside both circles are the same people
    def click
      radius = 84
      disc = lambda do |cx|
        96.times.map { |i| r = radius * 0.95 * Math.sqrt((i + 0.5) / 96); a = i * GOLDEN; [ cx + (r * Math.cos(a)), 150 + (r * Math.sin(a)) ] }
      end
      inside = ->((x, y), cx) { Math.hypot(x - cx, y - 150) < radius - 2 }
      left, right = disc[104], disc[196]
      shared = left.select { |point| inside[point, 196] }
      far = [ 128, 190, 268, 362, 470 ].each_with_index.map { |r, i| %(<circle cx="104" cy="150" r="#{r}" stroke-opacity="#{(0.3 / (i + 1)).round(2)}"/><circle cx="196" cy="150" r="#{r}" stroke-opacity="#{(0.3 / (i + 1)).round(2)}"/>) }
      links = shared.combination(2).select { |(x1, y1), (x2, y2)| Math.hypot(x1 - x2, y1 - y2) < 19 }.map { |a, b| "M#{at(*a)}L#{at(*b)}" }.join
      side = ->(cx, points, name) { %(<g class="#{name}"><circle cx="#{cx}" cy="150" r="#{radius}" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-width="2"/><path d="#{dots(points)}" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round"/></g>) }
      %(<g fill="none" stroke="#fff">#{far.join}</g>#{side[104, left.reject { |point| inside[point, 196] }, "near"]}#{side[196, right.reject { |point| inside[point, 104] }, "far"]}
        <path d="#{links}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><path d="#{dots(shared)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>)
    end
  end
end
