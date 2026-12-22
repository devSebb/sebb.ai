class ApplicationController < ActionController::Base
  private

  def render_not_found
    @meta = { title: "No room at this address · devSebb", description: "This page doesn't exist. Seven rooms do.", noindex: true }
    render "errors/not_found", formats: :html, layout: "application", status: :not_found
  end
end
