export function errorNotDeployed(chainId?: number) {
  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl border-2 border-red-300 p-8 fade-in">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-3xl font-bold text-red-600 mb-2">Contract Not Deployed</h1>
          <p className="text-gray-600 text-lg">
            The DigitalPet smart contract is not deployed on chain <span className="font-mono font-semibold text-red-500">#{chainId}</span>
          </p>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-pink-50 rounded-xl p-6 space-y-4">
          <h2 className="font-bold text-gray-800 text-lg mb-3">📝 Setup Instructions:</h2>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-white rounded-lg p-4 shadow-sm">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">1</span>
              <div>
                <p className="font-semibold text-gray-800">Deploy the Contract</p>
                <p className="text-gray-600 text-sm mt-1">Navigate to the <code className="bg-gray-100 px-2 py-1 rounded">backend</code> directory and deploy the DigitalPet smart contract</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 bg-white rounded-lg p-4 shadow-sm">
              <span className="flex-shrink-0 w-8 h-8 bg-pink-500 text-white rounded-full flex items-center justify-center font-bold">2</span>
              <div>
                <p className="font-semibold text-gray-800">Generate ABI Files</p>
                <p className="text-gray-600 text-sm mt-1">Run the <code className="bg-gray-100 px-2 py-1 rounded">genabi</code> script in the frontend directory to generate the contract interfaces</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 bg-white rounded-lg p-4 shadow-sm">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold">3</span>
              <div>
                <p className="font-semibold text-gray-800">Reload the Application</p>
                <p className="text-gray-600 text-sm mt-1">Refresh this page to connect to the deployed contract</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button 
            onClick={() => window.location.reload()} 
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-pink-500 px-8 py-3 font-semibold text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            🔄 Reload Page
          </button>
        </div>
      </div>
    </div>
  );
}


