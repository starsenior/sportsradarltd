import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

export function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="About Sports Radar Ltd | Professional Speed Measurement Since 1991"
        description="Sports Radar Ltd has engineered professional radar guns and speed displays since 1991. Trusted by coaches, athletes, law enforcement, and safety professionals worldwide."
        keywords="Sports Radar Ltd, about us, radar gun manufacturer, speed measurement company, professional radar systems, since 1991"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 md:py-7">
          <div className="container">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">About Sports Radar Ltd</h1>
            <p className="text-base md:text-xl text-blue-100 max-w-3xl">
              Engineering Excellence in Speed Measurement Technology Since 1991
            </p>
          </div>
        </section>

        {/* Our Story */}
        <section className="py-8 bg-white">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold mb-6 text-gray-900">Our Story</h2>
              <p className="text-lg text-gray-700 leading-relaxed mb-4">
                Sports Radar Ltd was established in 1991 and specializes in the engineering and manufacturing of radar guns and speed measurement technology. For over three decades, we've been a constant leader in this industry, providing professional-grade products for both professionals and amateurs who need to quickly and accurately record the speed of virtually any object.
              </p>
            </div>
          </div>
        </section>

        {/* Our Mission */}
        <section className="py-8 bg-gray-50">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold mb-6 text-gray-900">Our Mission</h2>
              <p className="text-lg text-gray-700 leading-relaxed mb-4">
                We are passionate about revolutionizing speed measurement technology and putting professional-grade tools in your hands at an affordable price. Whether you're a coach building championship teams, an athlete chasing personal records, a sports organization developing the next generation of talent, or a safety manager protecting your workforce—we're here to power your success with precision you can trust.
              </p>
            </div>
          </div>
        </section>

        {/* What We Offer */}
        <section className="py-8 bg-white">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold mb-6 text-gray-900">What We Offer</h2>
              <p className="text-lg text-gray-700 leading-relaxed mb-4">
                We manufacture a complete line of radar guns, LED speed displays, and accessories designed for diverse applications including sports training, traffic safety, and community speed awareness programs. Our products are known for their accuracy, reliability, and ease of use.
              </p>
              
              <div className="bg-blue-50 border-l-4 border-blue-600 p-6 mb-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Complete Solutions</h3>
                <p className="text-gray-700">
                  Many of our products are available as ready-to-go packages that include everything necessary for immediate deployment.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Our Commitment */}
        <section className="py-8 bg-gradient-to-br from-gray-900 to-gray-800 text-white">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-6">Our Commitment</h2>
              <p className="text-lg text-gray-200 leading-relaxed mb-6">
                We're committed to providing the most consumer-friendly and affordable radar products available. If you don't see what you need, use our contact form to discuss your custom needs. We look forward to working with you.
              </p>
              <a
                href="/contact"
                className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
              >
                Contact Us
              </a>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-8 bg-white">
          <div className="container">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto text-center">
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">30+</div>
                <div className="text-gray-600 font-medium">Years of Excellence</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">1991</div>
                <div className="text-gray-600 font-medium">Established</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">100%</div>
                <div className="text-gray-600 font-medium">Quality Commitment</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
