#import "Hand-Bridging-Header.h"

// XCTest's own classes behind its taps and swipes. They aren't public, but they are the only way to say
// where a finger is at every moment, which a flick, a slanted swipe or two fingers need. A new Xcode may
// rename them: then `HandPlay` answers with what is missing.
@interface XCPointerEventPath : NSObject
- (instancetype)initForTouchAtPoint:(CGPoint)point offset:(double)seconds;
- (void)moveToPoint:(CGPoint)point atOffset:(double)seconds;
- (void)liftUpAtOffset:(double)seconds;
@end

@interface XCSynthesizedEventRecord : NSObject
- (instancetype)initWithName:(NSString *)name interfaceOrientation:(long long)orientation;
- (void)addPointerEventPath:(id)path;
@end

@protocol HandSynthesizer
- (void)synthesizeEvent:(id)event completion:(void (^)(BOOL, NSError *))completion;
@end

NSString *HandPlay(NSArray *paths, NSInteger orientation) {
  XCSynthesizedEventRecord *record =
      [[NSClassFromString(@"XCSynthesizedEventRecord") alloc] initWithName:@"hand" interfaceOrientation:orientation];
  if (!record) return @"XCSynthesizedEventRecord is gone from XCTest";
  if (!NSClassFromString(@"XCPointerEventPath")) return @"XCPointerEventPath is gone from XCTest";

  for (NSArray *points in paths) {
    XCPointerEventPath *path = nil;
    double seconds = 0;
    for (NSArray *point in points) {
      CGPoint at = CGPointMake([point[0] doubleValue], [point[1] doubleValue]);
      seconds = [point[2] doubleValue];
      if (path) [path moveToPoint:at atOffset:seconds];
      else path = [[NSClassFromString(@"XCPointerEventPath") alloc] initForTouchAtPoint:at offset:seconds];
    }
    [path liftUpAtOffset:seconds + 0.001];
    [record addPointerEventPath:path];
  }

  __block NSString *problem = nil;
  @try {
    id synthesizer = [XCUIDevice.sharedDevice valueForKey:@"eventSynthesizer"];
    dispatch_semaphore_t done = dispatch_semaphore_create(0);
    [(id<HandSynthesizer>)synthesizer synthesizeEvent:record
                                           completion:^(BOOL ok, NSError *error) {
                                             if (!ok) problem = error.description ?: @"failed";
                                             dispatch_semaphore_signal(done);
                                           }];
    while (dispatch_semaphore_wait(done, DISPATCH_TIME_NOW)) {
      [NSRunLoop.currentRunLoop runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.01]];
    }
  } @catch (NSException *exception) {
    problem = exception.description;
  }
  return problem;
}
