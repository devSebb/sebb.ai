#!/usr/bin/env ruby
# Draws the devSebb mark once and writes every icon from it: ruby script/icons.rb
# Needs rsvg-convert (brew install librsvg). The drawing itself is in app/lib/portfolio/mark.rb.
# Each room lights the lower half in its own colour.
require "yaml"
require "open3"
require "fileutils"
require_relative "../app/lib/portfolio/mark"

PUBLIC = File.expand_path("../public", __dir__)
ROOMS = YAML.load_file(File.expand_path("../config/content/portfolio.yml", __dir__)).fetch("projects")
WALL, INK, GREEN = "#0A0A0A", "#F2F3F5", "#0ED762"

# scale: how much of the tile the mark fills. cut: its width, heavier at the smallest sizes.
def mark(lit: GREEN, plain: INK, tile: WALL, radius: 7, scale: 0.8, cut: 2.6)
  upper, lower = Portfolio::Mark.halves(cut: cut)
  shift = 16 * (1 - scale)
  <<~SVG
    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 32 32"><rect width="32" height="32" rx="#{radius}" fill="#{tile}"/><g transform="translate(#{(shift + scale * 0.4).round(3)} #{shift.round(3)}) scale(#{scale})"><path fill="#{plain}" d="#{upper}"/><path fill="#{lit}" d="#{lower}"/></g></svg>
  SVG
end

def png(svg, size)
  data, error, status = Open3.capture3("rsvg-convert", "-w", size.to_s, "-h", size.to_s, stdin_data: svg, binmode: true)
  abort error unless status.success?
  data
end

# An .ico is a small directory followed by the pictures. PNG pictures are allowed inside it.
def ico(pictures)
  offset = 6 + 16 * pictures.size
  entries = pictures.map do |size, data|
    [ size, size, 0, 0, 1, 32, data.bytesize, offset ].pack("CCCCvvVV").tap { offset += data.bytesize }
  end
  [ 0, 1, pictures.size ].pack("vvv") + entries.join + pictures.values.join
end

def save(name, data) = File.binwrite(File.join(PUBLIC, name), data)

small = mark(scale: 0.92, cut: 3.2, radius: 6)
plain = mark
save "icon.svg", plain
save "favicon.ico", ico({ 16 => png(small, 16), 32 => png(small, 32), 48 => png(plain, 48) })
save "favicon-96.png", png(plain, 96)                                      # what Google reads: square, over 48 px
save "apple-touch-icon.png", png(mark(radius: 0, scale: 0.66), 180)        # iOS rounds the corners itself
save "icon-192.png", png(plain, 192)
save "icon.png", png(plain, 512)
save "icon-maskable.png", png(mark(radius: 0, scale: 0.6), 512)            # inside the circle Android may cut

FileUtils.mkdir_p File.join(PUBLIC, "icons")
ROOMS.each do |room|
  lit = room["theme_color"]
  save "icons/#{room["slug"]}.svg", lit.upcase == "#FFFFFF" ? mark(lit: room["theme_bg"], tile: "#FFFFFF", plain: "#0A0A0A") : mark(lit: lit)
end
puts Dir.glob("#{PUBLIC}/{*.ico,*.png,icon.svg,icons/*}").map { |f| "#{f.delete_prefix("#{PUBLIC}/")} #{File.size(f)}" }
