#import <XCTest/XCTest.h>
/// Several finger paths in one go, each point with its own moment: [[ [x, y, seconds], ... ], ...]
NSString * _Nullable HandPlay(NSArray<NSArray<NSArray<NSNumber *> *> *> * _Nonnull paths, NSInteger orientation);
