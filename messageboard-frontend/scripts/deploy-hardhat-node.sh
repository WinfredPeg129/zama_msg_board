#!/bin/bash

# Deploy MessageBoard contract to local Hardhat node

echo "🚀 Deploying MessageBoard contract to Hardhat node..."

cd ../fhevm-hardhat-template

# Check if hardhat node is running
if ! nc -z localhost 8545; then
    echo "❌ Hardhat node is not running on localhost:8545"
    echo "Please start the node first with: npx hardhat node"
    exit 1
fi

# Deploy the contract
echo "📝 Running deployment..."
npx hardhat deploy --network localhost --tags MessageBoard

if [ $? -eq 0 ]; then
    echo "✅ MessageBoard deployed successfully!"
else
    echo "❌ Deployment failed"
    exit 1
fi

cd ../messageboard-frontend


