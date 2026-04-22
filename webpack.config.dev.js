const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');
const webpack = require('webpack');

module.exports = merge(common, {
  mode: 'development',
  devtool: 'inline-source-map',
  devServer: {
    liveReload: true,
    hot: true,
    open: true,
    static: ['./'],
  },
  plugins: [
    new webpack.DefinePlugin({
      __SERVER_URL__: JSON.stringify(process.env.SERVER_URL || 'http://localhost:3000'),
    }),
  ],
});
