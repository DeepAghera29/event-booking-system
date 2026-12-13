import React from 'react';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: {
    id: string;
    qrCode?: string;
    event: {
      name: string;
      venue: string;
      dateTime: string;
    };
    tickets: number;
    totalPrice: number;
    status: string;
  };
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({ isOpen, onClose, booking }) => {
  if (!isOpen) return null;

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" aria-hidden="true"></div>

        {/* Center modal */}
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div
          className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              onClick={onClose}
              className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
            >
              <span className="sr-only">Close</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="sm:flex sm:items-start">
            <div className="mt-3 text-center sm:mt-0 w-full">
              <h3 className="text-2xl leading-6 font-bold text-gray-900 mb-6">
                E-Ticket
              </h3>

              {/* QR Code */}
              <div className="mb-6 flex justify-center">
                <div className="bg-white p-4 rounded-lg border-4 border-blue-500 shadow-lg">
                  {booking.qrCode ? (
                    <img
                      src={booking.qrCode}
                      alt="Booking QR Code"
                      className="w-64 h-64"
                    />
                  ) : (
                    <div className="w-64 h-64 flex items-center justify-center bg-gray-100 text-gray-400">
                      No QR Code Available
                    </div>
                  )}
                </div>
              </div>

              {/* Booking Details */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 text-left space-y-4">
                <div className="text-center mb-4">
                  <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold bg-green-100 text-green-800">
                    ✓ Payment Successful
                  </span>
                </div>

                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">{booking.event.name}</h4>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 font-medium">Booking ID</p>
                    <p className="text-gray-900 font-mono text-xs">{booking.id.slice(0, 8)}...</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-medium">Status</p>
                    <p className="text-green-700 font-semibold">{booking.status}</p>
                  </div>
                </div>

                <hr className="border-gray-300" />

                <div>
                  <p className="text-gray-600 font-medium mb-1">📍 Venue</p>
                  <p className="text-gray-900">{booking.event.venue}</p>
                </div>

                <div>
                  <p className="text-gray-600 font-medium mb-1">📅 Date & Time</p>
                  <p className="text-gray-900">{formatDateTime(booking.event.dateTime)}</p>
                </div>

                <hr className="border-gray-300" />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-600 font-medium mb-1">🎫 Total Members</p>
                    <p className="text-2xl font-bold text-blue-600">{booking.tickets}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-medium mb-1">💰 Total Amount</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(booking.totalPrice)}</p>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                  <p className="text-xs text-yellow-800 text-center">
                    ⚠️ Please show this QR code at the venue for entry verification
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <div className="mt-6">
                <button
                  onClick={onClose}
                  className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeModal;
