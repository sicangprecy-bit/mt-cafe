import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send } from 'lucide-react';

type Message = {
  id: number;
  text: string;
  sender: 'me' | 'user';
  type?: 'text' | 'options' | 'card';
  options?: { label: string; action: string }[];
  image?: string;
};

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const addMessage = (msg: Omit<Message, 'id'>) => {
    setMessages(prev => [...prev, { ...msg, id: Date.now() }]);
  };

  const simulateTyping = async (text: string, delay = 800) => {
    setIsTyping(true);
    await new Promise(resolve => setTimeout(resolve, delay));
    setIsTyping(false);
    addMessage({ text, sender: 'me' });
  };

  const startChat = async () => {
    if (messages.length > 0) return;

    await simulateTyping("Welcome to Milk & Tea Antique 👋");

    addMessage({
      text: "What would you like to know?",
      sender: 'me',
      type: 'options',
      options: [
        { label: 'About us', action: 'about' },
        { label: 'Contact Us', action: 'contact' },
        { label: 'Where are we located?', action: 'location' },
        { label: 'Call us', action: 'call' },
        { label: 'Our Opening Hours', action: 'hours' },
      ]
    });
  };

  useEffect(() => {
    if (isOpen) startChat();
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleOption = async (action: string, label: string) => {
    addMessage({ text: label, sender: 'user' });

    switch (action) {
      case 'about':
        await simulateTyping("We are a milk tea & coffee shop serving fresh drinks daily.");
        break;

      case 'contact':
        await simulateTyping("Facebook: facebook.com/milkandteaantique");
        break;

      case 'location':
        await simulateTyping(
          "Brgy. 8, Tejares Bldg., Bagumbayan, San Jose, Antique across St. Anthony's College."
        );
        addMessage({
          text: "Store Location",
          sender: 'me',
          type: 'card',
          image:
            "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541853/venue2_qnddye.webp",
        });
        break;

      case 'call':
        await simulateTyping("0908 202 6472");
        break;

      case 'hours':
        await simulateTyping(
          "Mon-Fri: 7AM - 8PM\nSat: 8AM - 9PM\nSun: 9AM - 6PM"
        );
        break;
    }

    addMessage({
      text: "Anything else?",
      sender: 'me',
      type: 'options',
      options: [
        { label: 'About us', action: 'about' },
        { label: 'Contact Us', action: 'contact' },
        { label: 'Where are we located?', action: 'location' },
        { label: 'Call us', action: 'call' },
        { label: 'Our Opening Hours', action: 'hours' },
      ]
    });
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-[60] w-14 h-14 bg-black text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
      >
        {isOpen ? <X /> : <MessageCircle />}
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-[60] w-[350px] max-w-[calc(100vw-3rem)] h-[500px] bg-white rounded-3xl shadow-2xl border border-black flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-black text-white flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center overflow-hidden">
                <img
                   src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777540886/logz_bikk8k.webp"
                  alt="Store"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h4 className="font-bold text-sm">Milk & Tea Antique</h4>
                <p className="text-[10px] opacity-80">Chatbot</p>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'me' ? 'justify-start' : 'justify-end'}`}
                >
                  <div className="max-w-[80%] space-y-2">
                    <div
                      className={`p-3 rounded-2xl text-sm ${
                        msg.sender === 'me'
                          ? 'bg-gray-100 text-black'
                          : 'bg-black text-white'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* IMAGE CARD */}
                    {msg.type === 'card' && msg.image && (
                      <img
                        src={msg.image}
                        className="rounded-xl border border-black mt-2"
                        alt="location"
                      />
                    )}

                    {msg.type === 'options' && (
                      <div className="flex flex-wrap gap-2">
                        {msg.options?.map((opt, i) => (
                          <button
                            key={i}
                            onClick={() => handleOption(opt.action, opt.label)}
                            className="text-xs px-3 py-1.5 bg-white border border-black text-black rounded-full hover:bg-black hover:text-white transition-colors"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 p-3 rounded-2xl flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" />
                    <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-black flex items-center space-x-2">
              <input
                type="text"
                placeholder="Type a message..."
                className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm focus:ring-1 focus:ring-black outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = e.currentTarget.value;
                    if (val.trim()) {
                      addMessage({ text: val, sender: 'user' });
                      e.currentTarget.value = '';
                      simulateTyping("Please use buttons for info 😊");
                    }
                  }
                }}
              />
              <button className="p-2 text-black hover:bg-gray-200 rounded-full">
                <Send size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}